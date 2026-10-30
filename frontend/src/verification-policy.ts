/**
 * Export verification is fail-cautious: barcode decoders can miss partially
 * damaged, low-resolution or unsupported QR codes. A zero-result scan is
 * not evidence that all encoded private data has been removed.
 */
export function qrExportStatus(decodedCount:number|null):'failed'|'incomplete'{
 if(decodedCount!==null&&(!Number.isInteger(decodedCount)||decodedCount<0))throw Error('Invalid QR scan count.');
 return decodedCount!==null&&decodedCount>0?'failed':'incomplete';
}
