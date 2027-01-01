import type {Account,Contact,DB,Script} from '../frontend/src/business'
export function assignedMenu(db:DB,number:Account|undefined,contact:Contact,input:string,now?:number):Script|undefined
export function businessMenu(kind:'karma'|'gstore'):Script
