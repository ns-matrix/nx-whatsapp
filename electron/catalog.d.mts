import type {Account,Item,Attachment} from '../frontend/src/business'
export function catalog(items: Item[], account?: Account): Item[]
export function matchProduct(items: Item[], text: string): Item|undefined
export function productReply(item: Item): {text:string,file?:Attachment,photo?:string}
