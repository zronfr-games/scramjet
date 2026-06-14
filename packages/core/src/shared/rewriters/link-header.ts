import { ScramjetContext } from "@/shared";
import { rewriteUrl, unrewriteUrl, URLMeta } from "@rewriters/url";

const LINK_URL_RE = /<([^>]+)>/gi;

export function rewriteLinkHeader(
	link: string,
	context: ScramjetContext,
	meta: URLMeta
) {
	return link.replace(LINK_URL_RE, (_match, p1) => {
		return `<${rewriteUrl(p1, context, meta)}>`;
	});
}

export function unrewriteLinkHeader(
	header: string,
	context: ScramjetContext
) {
	return header.replace(
		LINK_URL_RE,
		(_match, p1) => `<${unrewriteUrl(p1, context)}>`
	);
}
