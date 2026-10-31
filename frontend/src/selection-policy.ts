/**
 * ShareShield V2 intentional VID-preservation policy.
 * VID/BID are not produced by the active detector. Defense in depth:
 * legacy VID finding IDs cannot be selected through checkboxes, bulk actions
 * or the export API.
 * Users may still apply explicit manual masks where privacy requires it.
 */
export const isVirtualId=(finding:{category:string}):boolean=>
 ['VIRTUAL_ID','AADHAAR_VIRTUAL_ID'].includes(finding.category.trim().toUpperCase());
export const selectableFinding=(finding:{category:string}):boolean=>!isVirtualId(finding);
export const selectableFindingIds=<T extends {id:string;category:string}>(items:readonly T[]):string[]=>
 items.filter(selectableFinding).map(f=>f.id);
