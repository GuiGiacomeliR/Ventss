/** Runs before route imports. Never cancel preload errors: Vite would resolve
 * the failed import as undefined, which crashes TanStack's lazy component. */
export const CHUNK_RECOVERY_SCRIPT = `(function(){
var K="vents-chunk-reload";
function r(m){
if(!/Importing a module script failed|Failed to fetch dynamically imported module|error loading dynamically imported module/i.test(m||""))return;
try{
var t=+sessionStorage.getItem(K)||0;
if(Date.now()-t<10000)return;
sessionStorage.setItem(K,String(Date.now()));
location.reload();
}catch(e){/* Storage may be unavailable; preserve the original loading error. */}
}
window.addEventListener("vite:preloadError",function(e){r(e&&e.payload&&(e.payload.message||String(e.payload)))});
window.addEventListener("error",function(e){r(e&&e.message)});
window.addEventListener("unhandledrejection",function(e){r(e&&e.reason&&(e.reason.message||String(e.reason)))});
})();`;