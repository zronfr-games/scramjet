import { ScramjetClient } from "@client/index";
import { foreignContextForNode } from "./element";
import { rewriteInlineHtml } from "@client/shared/html-rewrite";

export default function (client: ScramjetClient, _self: Self) {
	client.Proxy("Range.prototype.createContextualFragment", {
		apply(ctx) {
			ctx.args[0] = rewriteInlineHtml(
				ctx.args[0],
				client,
				"Range.prototype.createContextualFragment",
				foreignContextForNode(client, ctx.this.startContainer)
			);
		},
	});
}
