import Dexie, {type Table} from "dexie";
export type LookupRow = {
id?:number;
dateISO:string;
apiIndexText:string;
mappedScore:number;
decidedFrom:string;
createdAt:number
};

class LookupDB extends Dexie{

 lookups!: Table<LookupRow,number>;
 constructor(){
    super("carbonIndexDB");
    this.version(1).stores({
    lookups:"++id,dateISO,createdAt"
    });
 } 

}

export const db = new LookupDB();
