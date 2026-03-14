/**
 * Formats a quantity based on its Unit of Measure (UOM) and quantity per box.
 * 
 * @param qty Total quantity (e.g. 25)
 * @param uom Unit of Measure (e.g. 'EA', 'BOX') Defaults to 'EA'
 * @param qtyPerBox How many EA are in one BOX. Only applies if UOM is 'BOX'.
 * @returns Formatted string (e.g. "2 BOX 5 EA", "25 EA")
 */
export function formatQty(qty: number, uom?: string, qtyPerBox?: number | null): string {
  const currentUom = (uom || 'EA').toUpperCase();
  
  if (currentUom === 'BOX' && qtyPerBox && qtyPerBox > 0) {
    const boxes = Math.floor(qty / qtyPerBox);
    const remainders = qty % qtyPerBox;
    
    if (boxes > 0 && remainders > 0) {
      return `${boxes} BOX ${remainders} EA`;
    } else if (boxes > 0 && remainders === 0) {
      return `${boxes} BOX`;
    } else {
      return `${qty} EA`;
    }
  }

  return `${qty} EA`;
}
