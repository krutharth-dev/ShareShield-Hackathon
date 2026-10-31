/**
 * ShareShield V2 intentional VID-preservation policy.
 * In experimental judge and standard modes, VID is visible for review, but
 * NEVER selectable through finding checkboxes or bulk-selection shortcuts.
 * Users may still apply explicit manual masks where privacy requires it.
 */
export const isVirtualId=(finding:{category:string}):boolean=>
 ['VIRTUAL_ID','AADHAAR_VIRTUAL_ID'].includes(finding.category.trim().toUpperCase());
export const selectableFinding=(finding:{category:string}):boolean=>!isVirtualId(finding);
export const selectableFindingIds=<T extends {id:string;category:string}>(items:readonly T[]):string[]=>
 items.filter(selectableFinding).map(f=>f.id);
