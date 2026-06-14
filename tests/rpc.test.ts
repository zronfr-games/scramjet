import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  RpcHelper,
  type RpcDescription,
  type MethodsDefinition,
} from "../packages/rpc/index";

type TestServerbound = {
  echo: [{ msg: string }, string];
  noReturn: [{ x: number }];
  failMethod: [{ reason: string }, never];
};

type TestClientbound = {
  ping: [{ ts: number }, number];
};

describe("RpcHelper", () => {
  let sendRawA: ReturnType<typeof vi.fn>;
  let sendRawB: ReturnType<typeof vi.fn>;
  let serverMethods: MethodsDefinition<TestServerbound>;
  let clientMethods: MethodsDefinition<TestClientbound>;
  let rpcA: RpcHelper<TestServerbound, TestClientbound>;
  let rpcB: RpcHelper<TestClientbound, TestServerbound>;

  beforeEach(() => {
    sendRawA = vi.fn();
    sendRawB = vi.fn();

    serverMethods = {
      echo: vi.fn(async ({ msg }) => [msg, []] as [string, Transferable[]]),
      noReturn: vi.fn(async () => undefined as unknown as Promise<void>),
      failMethod: vi.fn(async ({ reason }) => {
        throw new Error(reason);
      }),
    };

    clientMethods = {
      ping: vi.fn(async ({ ts }) => [ts, []] as [number, Transferable[]]),
    };

    rpcA = new RpcHelper<TestServerbound, TestClientbound>(
      serverMethods,
      "test-rpc",
      sendRawA,
    );

    rpcB = new RpcHelper<TestClientbound, TestServerbound>(
      clientMethods,
      "test-rpc",
      sendRawB,
    );
  });

  describe("call", () => {
    it("sends a request message via sendRaw", () => {
      rpcA.call("ping", { ts: 123 });
      expect(sendRawA).toHaveBeenCalledWith(
        {
          "test-rpc": {
            $type: "request",
            $method: "ping",
            $args: { ts: 123 },
            $token: 0,
          },
        },
        [],
      );
    });

    it("increments the token counter", () => {
      rpcA.call("ping", { ts: 1 });
      rpcA.call("ping", { ts: 2 });
      expect(rpcA.counter).toBe(2);
    });

    it("passes transfer array to sendRaw", () => {
      const ab = new ArrayBuffer(8);
      rpcA.call("ping", { ts: 1 }, [ab]);
      expect(sendRawA).toHaveBeenCalledWith(expect.any(Object), [ab]);
    });
  });

  describe("recieve (responses)", () => {
    it("resolves the promise when a response arrives", async () => {
      const promise = rpcA.call("ping", { ts: 42 });

      rpcA.recieve({
        "test-rpc": {
          $type: "response",
          $token: 0,
          $data: 42,
        },
      });

      await expect(promise).resolves.toBe(42);
    });

    it("rejects the promise when an error response arrives", async () => {
      const promise = rpcA.call("ping", { ts: 1 });

      rpcA.recieve({
        "test-rpc": {
          $type: "response",
          $token: 0,
          $error: "something went wrong",
        },
      });

      await expect(promise).rejects.toThrow("something went wrong");
    });

    it("ignores responses for unknown tokens", () => {
      rpcA.recieve({
        "test-rpc": {
          $type: "response",
          $token: 999,
          $data: "ignored",
        },
      });
    });
  });

  describe("recieve (requests)", () => {
    it("calls the local method and sends back a response", async () => {
      rpcA.recieve({
        "test-rpc": {
          $type: "request",
          $method: "echo",
          $args: { msg: "hello" },
          $token: 10,
        },
      });

      await vi.waitFor(() => {
        expect(sendRawA).toHaveBeenCalledWith(
          {
            "test-rpc": {
              $type: "response",
              $token: 10,
              $data: "hello",
            },
          },
          [],
        );
      });
    });

    it("sends an error response when the method throws", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});

      rpcA.recieve({
        "test-rpc": {
          $type: "request",
          $method: "failMethod",
          $args: { reason: "test error" },
          $token: 20,
        },
      });

      await vi.waitFor(() => {
        expect(sendRawA).toHaveBeenCalledWith(
          {
            "test-rpc": {
              $type: "response",
              $token: 20,
              $error: expect.stringContaining("test error"),
            },
          },
          [],
        );
      });

      consoleSpy.mockRestore();
    });
  });

  describe("recieve (edge cases)", () => {
    it("ignores null/undefined data", () => {
      expect(() => rpcA.recieve(null)).not.toThrow();
      expect(() => rpcA.recieve(undefined)).not.toThrow();
    });

    it("ignores data without the rpc id key", () => {
      expect(() => rpcA.recieve({ other: {} })).not.toThrow();
    });

    it("ignores non-object data", () => {
      expect(() => rpcA.recieve(42)).not.toThrow();
      expect(() => rpcA.recieve("string")).not.toThrow();
    });

    it("ignores unknown $type values", () => {
      expect(() =>
        rpcA.recieve({
          "test-rpc": { $type: "unknown", $token: 0 },
        }),
      ).not.toThrow();
    });
  });

  describe("end-to-end communication", () => {
    it("two RpcHelpers can communicate via wired sendRaw", async () => {
      // Use refs so the send functions can reference the peer after construction
      let peerA: RpcHelper<TestServerbound, TestClientbound>;
      let peerB: RpcHelper<TestClientbound, TestServerbound>;

      peerA = new RpcHelper<TestServerbound, TestClientbound>(
        serverMethods,
        "wire",
        (data, transfer) => peerB.recieve(data),
      );
      peerB = new RpcHelper<TestClientbound, TestServerbound>(
        clientMethods,
        "wire",
        (data, transfer) => peerA.recieve(data),
      );

      const result = await peerB.call("echo", { msg: "round-trip" });
      expect(result).toBe("round-trip");
    });
  });
});
