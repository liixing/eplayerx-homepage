import { publicAssetUrl } from "../../../src/blocks/storage.js";

// Both locales use the same 2:3 posters mirrored from Kometa's studio set.
// https://github.com/Kometa-Team/Default-Images/tree/e0ebaa4b89eeda9f91989fe647dcbe359d4161b5/studio
export const STUDIO_IMG_BASE = publicAssetUrl("blocks/covers/studios/v1/");

export interface StudioSection {
	blockIdSuffix: string;
	title: string;
	label: string;
	companyId: number;
	img: string;
}

const studios: Omit<StudioSection, "img">[] = [
	{
		blockIdSuffix: "studio-20th-century",
		title: "20th Century Studios",
		label: "20th Century",
		companyId: 127928,
	},
	{
		blockIdSuffix: "studio-a24",
		title: "A24",
		label: "A24",
		companyId: 41077,
	},
	{
		blockIdSuffix: "studio-amblin",
		title: "Amblin Entertainment",
		label: "Amblin",
		companyId: 56,
	},
	{
		blockIdSuffix: "studio-columbia",
		title: "Columbia Pictures",
		label: "Columbia",
		companyId: 3614,
	},
	{
		blockIdSuffix: "studio-dc",
		title: "DC Studios",
		label: "DC",
		companyId: 429,
	},
	{
		blockIdSuffix: "studio-dreamworks",
		title: "DreamWorks Pictures",
		label: "DreamWorks",
		companyId: 7,
	},
	{
		blockIdSuffix: "studio-legendary",
		title: "Legendary Pictures",
		label: "Legendary",
		companyId: 923,
	},
	{
		blockIdSuffix: "studio-lionsgate",
		title: "Lionsgate",
		label: "Lionsgate",
		companyId: 1632,
	},
	{
		blockIdSuffix: "studio-lucasfilm",
		title: "Lucasfilm Ltd.",
		label: "Lucasfilm",
		companyId: 1,
	},
	{
		blockIdSuffix: "studio-mgm",
		title: "Metro Goldwyn Mayer",
		label: "MGM",
		companyId: 21,
	},
	{
		blockIdSuffix: "studio-millennium",
		title: "Millennium Media",
		label: "Millennium",
		companyId: 1020,
	},
	{
		blockIdSuffix: "studio-miramax",
		title: "Miramax",
		label: "Miramax",
		companyId: 14,
	},
	{
		blockIdSuffix: "studio-newline",
		title: "New Line Cinema",
		label: "New Line",
		companyId: 12,
	},
	{
		blockIdSuffix: "studio-orion",
		title: "Orion Pictures",
		label: "Orion",
		companyId: 267168,
	},
	{
		blockIdSuffix: "studio-paramount",
		title: "Paramount Pictures",
		label: "Paramount",
		companyId: 4,
	},
	{
		blockIdSuffix: "studio-pixar",
		title: "Pixar Animation Studios",
		label: "Pixar",
		companyId: 3,
	},
	{
		blockIdSuffix: "studio-sony",
		title: "Sony Pictures",
		label: "Sony",
		companyId: 11073,
	},
	{
		blockIdSuffix: "studio-universal",
		title: "Universal Pictures",
		label: "Universal",
		companyId: 33,
	},
	{
		blockIdSuffix: "studio-disney",
		title: "Walt Disney Pictures",
		label: "Disney",
		companyId: 2,
	},
	{
		blockIdSuffix: "studio-warner",
		title: "Warner Bros. Pictures",
		label: "Warner",
		companyId: 174,
	},
];

export const GLOBAL_STUDIOS: StudioSection[] = studios.map((studio) => ({
	...studio,
	img: `${studio.blockIdSuffix}.jpg`,
}));

export function studioBlockId(
	prefix: "community-ar" | "community-zh",
	suffix: string,
) {
	return `${prefix}-${suffix}`;
}
