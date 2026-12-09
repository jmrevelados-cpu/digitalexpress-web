const limits = {nombre:160, documento:60, domicilio:240, correo:200, telefono:40, representante:160, sede:20, bien:10, descripcion:500, monto:20, tipo:10, detalle:4000, pedido:4000};
export async function onRequestPost({request,env}) {
  const reply=(data,status)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
  if(request.headers.get('Origin')!==new URL(request.url).origin)return reply({},403);
  if(!env.LIBRO_DB)return reply({},503);
  let body;
  try {body=await request.json()}catch{return reply({},400)}
  const {attempt,data}=body||{};
  if(typeof attempt!=='string'||!/^\w{8}-[\da-f-]{27}$/i.test(attempt)||!data||typeof data!=='object')return reply({},400);
  const clean={};
  for(const [key,max] of Object.entries(limits)){
    if(typeof data[key]!=='string'||data[key].length>max)return reply({},400);
    clean[key]=data[key].trim();
  }
  if(['nombre','documento','domicilio','correo','descripcion','detalle','pedido'].some(k=>!clean[k])||!/^\S+@\S+\.\S+$/.test(clean.correo)||!['Primavera','Monte Grande','Chorrillos','Web'].includes(clean.sede)||!['Reclamo','Queja'].includes(clean.tipo)||!['Producto','Servicio'].includes(clean.bien)||(clean.monto&&!/^\d+(\.\d{1,2})?$/.test(clean.monto)))return reply({},400);
  const payload=JSON.stringify(clean);
  try {
    const [,result]=await env.LIBRO_DB.batch([
      env.LIBRO_DB.prepare('INSERT INTO hojas (intento, fecha, datos) VALUES (?, ?, ?) ON CONFLICT(intento) DO NOTHING').bind(attempt,new Date().toISOString(),payload),
      env.LIBRO_DB.prepare('SELECT numero, fecha, datos FROM hojas WHERE intento=?').bind(attempt)
    ]);
    const row=result.results[0];
    if(row.datos!==payload)return reply({},409);
    return reply({numero:'WEB-'+String(row.numero).padStart(7,'0'),fecha:row.fecha},200);
  } catch {return reply({},503)}
}
export async function onRequestHead({env}) {
  try {
    await env.LIBRO_DB.prepare('SELECT numero FROM hojas LIMIT 0').all();
    return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  } catch {return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}
}
