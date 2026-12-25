import {identity} from "../../server"
import {rewrite} from "../../rewrite"
export async function POST(req:Request){
 if(req.headers.get("x-aurix")!=="1")return Response.json({},{status:401})
 const host=req.headers.get("host")
 if(process.env.OLLAMA_MODEL && host==="localhost:3000" && req.headers.get("origin")==="http://localhost:3000" && process.env.NODE_ENV==="development")
   return rewrite(req,"ollama",process.env.OLLAMA_MODEL)
 const user=await identity(req)
 if(!user||req.headers.get("x-aurix-owner")!==user.id)return Response.json({},{status:401})
 return rewrite(req,"openai",process.env.AI_ALLOWED_USERS?.split(",").includes(user.id)?process.env.OPENAI_API_KEY||"":"")
}
