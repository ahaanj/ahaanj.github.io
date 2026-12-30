// Only arithmetic is accepted. Never evaluate the input as JavaScript.
export function calculate(input){
 const text=input.replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').trim()
 if(!text||text.length>128)return 'Check expression'
 let cursor=0
 function take(c){
  while(text[cursor]===' ')cursor++
  if(text[cursor]!==c)return false
  cursor++
  return true
 }
 function number(){
  if(take('-'))return -number()
  if(take('+'))return number()
  if(take('(')){
   const n=sum()
   return take(')')?n:NaN
  }
  const digits=text.slice(cursor).match(/^(?:\d+(?:\.\d*)?|\.\d+)/)
  if(!digits)return NaN
  cursor+=digits[0].length
  return Number(digits[0])
 }
 function product(){
  let n=number()
  while(true){
   if(take('*'))n*=number()
   else if(take('/'))n/=number()
   else return n
  }
 }
 function sum(){
  let n=product()
  while(true){
   if(take('+'))n+=product()
   else if(take('-'))n-=product()
   else return n
  }
 }
 const answer=sum()
 return cursor===text.length&&Number.isFinite(answer)?String(+answer.toPrecision(12)):'Check expression'
}
