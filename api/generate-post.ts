type ApiRequest={method?:string}
type ApiResponse={status:(code:number)=>ApiResponse;json:(body:unknown)=>void;setHeader:(name:string,value:string)=>void}
// Public build must never consume an owner's server-side model key. Legacy path fails
// closed even when a previous deployment has a Gemini environment variable configured.
export default function handler(request:ApiRequest,response:ApiResponse){
 response.setHeader('Content-Type','application/json; charset=utf-8')
 response.setHeader('Cache-Control','no-store')
 if(request.method!=='POST'){response.setHeader('Allow','POST');response.status(405).json({error:'Use POST.'});return}
 response.status(410).json({error:'Server-funded generation is disabled. Connect your own OpenRouter key or use the offline starter.'})
}
