import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
assert.equal(process.env.NEXT_PUBLIC_GOOGLE_ENABLED,'true')
const client = createClient(url,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,{auth:{flowType:'pkce',persistSession:false,autoRefreshToken:false}})
const redirectTo='http://localhost:3000/?signedin=1'
const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo,skipBrowserRedirect:true}})
assert.ifError(error)
const target=new URL(data.url)
assert.equal(target.origin,url)
assert.equal(target.pathname,'/auth/v1/authorize')
assert.equal(target.searchParams.get('provider'),'google')
assert.equal(target.searchParams.get('redirect_to'),redirectTo)
assert.ok(target.searchParams.get('code_challenge'))
console.log('Local Google authorization URL and PKCE checks passed')
