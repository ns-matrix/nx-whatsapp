// Unassigned legacy products belong to the shared catalog.
export function catalog(items, account) {
  const ownNames = new Set(items.filter(x=>x.account && x.account===account?.id).map(x=>normalize(x.name)))
  return items.filter(x => x.account ? x.account === account?.id :
    !(account?.kb && !account.shared) && !ownNames.has(normalize(x.name)))
}

const normalize = text => text.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ')
export function matchProduct(items, text) {
  const query = normalize(text)
  const hits = items.filter(x => {
    const key = normalize(x.name)
    if (!key) return false
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
    return new RegExp('(?:^|[^\\p{L}\\p{N}\\p{M}])'+escaped+'(?=$|[^\\p{L}\\p{N}\\p{M}])','u').test(query)
  })
  const unique = hits.filter(x=> !hits.some(y=>normalize(y.name)!==normalize(x.name)&&normalize(y.name).includes(normalize(x.name))))
  return unique.length===1 ? unique[0] : undefined
}
export function productReply(item) {
  return {text:item.name+' · ₹'+item.price, file:item.file, photo:item.file?undefined:item.photo||undefined}
}
