// Same seven fields and units as sensors_log.txt in the BNO055 / BMP390 sketch.
export const columns = ['Time(ms)','Heading','Roll','Pitch','Temp(C)','Pressure(Pa)','Altitude(m)']
export const sample = Array.from({length:65}, (_,t)=>{
 const down=Math.max(0,t-12)
 const h=down ? 364*(1-down/52) : 364*Math.sin(t*Math.PI/24)**2
 const r=n=>Math.round(n*100)/100
 return [t*1000, r(54+Math.sin(t/6)*15+t*1.7),r(7*Math.sin(t*.66)),r(3*Math.cos(t*.35)-1.7),
  r(21.1-h*.0065), r(101325*(1-h/44330)**5.255),r(h)]
})
export function parseLog(text){
 const [head,...rows]=text.trim().split(/\r?\n/)
 if(head.trim()!==columns.join(',')||rows.length<2)throw Error('Use a seven-column sensors_log file with at least two samples.')
 let last=-1
 return rows.map((row,i)=>{
  const parts=row.split(',')
  const fields=parts.map(Number)
  if(parts.length!==7||parts.some(p=>!p.trim())||fields.some(n=>!Number.isFinite(n)||Math.abs(n)>1e13)||fields[0]<=last)
   throw Error('Check the timestamps and sensor values on line '+(i+2)+'.')
  last=fields[0]
  return fields
 })
}
