import { useState , useMemo,useEffect} from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'

import {db,type LookupRow} from './db'

type ApiItem={
   from :string;
   to:string;
   intensity:{
    forecast:number | null;
    actual :number | null;
    index: "very low"|"low"|"moderate"|"high"|"very high"|null
   };

};

const INDEX_TO_SCORE: Record<string,number> ={
 
 "very low":10,
 low:25,
 moderate:50,
 high:75,
 "very high":100

}

function mapIndexToScore(indexText: string| null):number|null{

  if(!indexText) return null;
  return INDEX_TO_SCORE[indexText]??null;
}

function isoDate(d:Date){
  return d.toISOString().slice(0,10);
}


function App() {
  const [dateISO,setDateISO] = useState(isoDate(new Date()));
  const[loading,setLoading] = useState(false);
  const [error,setError] = useState<string|null>(null);
  const[history,setHistory] = useState<LookupRow[]>([]);

  async function refereshHistory() {
    const rows = await db.lookups.orderBy("createdAt").reverse().toArray();
    setHistory(rows);
  }

  useEffect(()=>{
     refereshHistory();
  },[]);

  async function handleSubmit(e:React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

try{

  const url = `https://api.carbonintensity.org.uk/intensity/date/${dateISO}`;
  const res = await fetch(url);

  if(!res.ok) throw new Error(`http ${res.status}`);
  const json =await res.json();
  const items:ApiItem[] =json?.data ?? [];

  if(!items.length ) throw new Error ("No Data for that date");
  const counts = new Map<string , number>();

  for(const it of items){
    const label = (it.intensity.index || "").toLowerCase().trim();
    if(!label) continue;
    counts.set(label, (counts.get(label) || 0 )+ 1);


  }
  if(!counts.size) throw new Error("No Index Labels in API response");

  let bestLabel = "";
  let bestCount = -1;

  counts.forEach((c,k)=>{
    if(c > bestCount ){
      bestCount = c;
      bestLabel = k;
    }
  });

   const mapped = mapIndexToScore(bestLabel);
   if(mapped == null) throw new Error(`Unknown Index"${bestLabel}"`)

  const row : LookupRow = {
    dateISO ,
    apiIndexText: bestLabel as LookupRow["apiIndexText"],
    mappedScore :mapped,
    decidedFrom:"mode-of-day",
    createdAt:Date.now(),
  }
 
  //UI

  await db.lookups.add(row);
  await refereshHistory();

} catch(err:any) {}
 finally{
  setLoading(false);
 }
  }

  const todayMax = useMemo(()=>isoDate(new Date()),[])
  
return (
<>



 <div>
  <h2>History</h2>
  {history.length > 0  && (
    
    <table>
      <thead>
        <tr>
  
                    <th>
            date
          </th>
                    <th>
            Api Index Text
          </th>
                    <th>
            Mapped Score
          </th>
                    <th>
            Decided From
          </th>
        </tr>
      </thead>
      <tbody>
        {history.map((r)=>(
          <tr key={r.id}>
              <td>{r.dateISO}</td>
              <td>{r.apiIndexText}</td>
              <td>{r.mappedScore}</td>
              <td>{r.decidedFrom}</td>

          </tr>
        ))}
      </tbody>
    </table>

  )};
 </div>

</>
);

}

export default App
