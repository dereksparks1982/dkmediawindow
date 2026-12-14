/* Shared, pure favourites view selectors. Never write the saved IDs. */
(function(root){"use strict";
function keepFavouriteScope(scope,explicit,saved){return explicit&&saved?"@favorites":scope==="@favorites"?"@favorites":"";}
function favoriteRows(rows,ids){const byId=new Map();for(const r of rows)if(r?.radio&&ids.has(r.id)&&!r.offAir&&!byId.has(r.id))byId.set(r.id,r);return [...byId.values()];}
const api={keepFavouriteScope,favoriteRows};if(typeof module==="object"&&module.exports)module.exports=api;else root.DKFavouriteScope=api;
})(typeof globalThis==="object"?globalThis:this);
