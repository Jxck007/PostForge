export const platforms={
 linkedin:{name:'LinkedIn',url:'https://www.linkedin.com/feed/',limit:3000},
 x:{name:'X',url:'https://x.com/compose/post',limit:280},
 instagram:{name:'Instagram',url:'https://www.instagram.com/',limit:2200},
 facebook:{name:'Facebook',url:'https://www.facebook.com/',limit:63206},
 threads:{name:'Threads',url:'https://www.threads.net/',limit:500}
} as const
export type Platform=keyof typeof platforms
export function validPlatform(value:unknown):value is Platform{return typeof value==='string'&&Object.hasOwn(platforms,value)}
