import { rewriteHtml } from "@rewriters/html";
import type { ForeignContext } from "@/shared/rewriters/html";
import type { ScramjetClient } from "@client/index";

export function rewriteInlineHtml(
	html: string,
	client: ScramjetClient,
	apisource: string,
	foreignContext?: ForeignContext
): string {
	return rewriteHtml(html, client.context, client.meta, {
		loadScripts: false,
		inline: true,
		source: client.url.href,
		apisource,
		foreignContext,
	});
}
