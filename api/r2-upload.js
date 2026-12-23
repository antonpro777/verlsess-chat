import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'node:crypto'

const required = ['R2_ACCOUNT_ID','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','R2_BUCKET','R2_PUBLIC_URL']
const safeName = (name='upload') => name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100) || 'upload'

export default async function handler(req,res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow','POST')
    return res.status(405).json({error:'Method not allowed'})
  }
  const missing=required.filter(key=>!process.env[key])
  const supabaseUrl=process.env.VITE_SUPABASE_URL
  const supabaseKey=process.env.VITE_SUPABASE_ANON_KEY
  if(missing.length||!supabaseUrl||!supabaseKey) {
    return res.status(503).json({error:'R2 storage is not configured on the server.'})
  }
  const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'')
  if(!token) return res.status(401).json({error:'Authentication required.'})
  const authClient=createClient(supabaseUrl,supabaseKey,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data:{user},error:authError}=await authClient.auth.getUser(token)
  if(authError||!user) return res.status(401).json({error:'Invalid or expired session.'})

  const {fileName,contentType='application/octet-stream',size}=req.body||{}
  if(!Number.isFinite(size)||size<=0||size>50*1024*1024) {
    return res.status(400).json({error:'File size must be between 1 byte and 50 MB.'})
  }
  if(typeof contentType!=='string'||contentType.length>150) {
    return res.status(400).json({error:'Invalid content type.'})
  }

  try {
    const client=new S3Client({
      region:'auto',
      endpoint:`https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials:{accessKeyId:process.env.R2_ACCESS_KEY_ID,secretAccessKey:process.env.R2_SECRET_ACCESS_KEY}
    })
    const key=`${user.id}/${Date.now()}-${randomUUID()}-${safeName(fileName)}`
    const command=new PutObjectCommand({
      Bucket:process.env.R2_BUCKET,
      Key:key,
      ContentType:contentType,
      Metadata:{'owner-id':user.id}
    })
    const uploadUrl=await getSignedUrl(client,command,{expiresIn:300})
    const base=process.env.R2_PUBLIC_URL.replace(/\/$/,'')
    return res.status(200).json({uploadUrl,publicUrl:`${base}/${key}`})
  } catch(error) {
    console.error('R2 signed upload error:',error)
    return res.status(500).json({error:'Could not prepare Cloudflare R2 upload.'})
  }
}
