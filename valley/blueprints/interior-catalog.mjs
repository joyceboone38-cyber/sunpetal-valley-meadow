// These are the actual approved Blossomwood models from the shared blueprint
// asset manifest, not copies of architecture or outdoor props.
export const INTERIOR_CATALOG=Object.freeze([
 ['d4e499970dde15da','Dream bed','Bedroom','🛏️','Existing_Blossomwood_Dream_Bed.glb'],
 ['ea39432014e81fcb','Nightstand','Bedroom','🌼','Blossom_Nightstand.glb'],
 ['ce90963339a6afe1','Wardrobe','Bedroom','🧥','Blossom_Wardrobe.glb'],
 ['4b87e5156a2a0c9c','Dresser','Bedroom','🪞','Blossom_Dresser.glb'],
 ['2cba4def2632aea6','Dressing vanity','Bedroom','🌷','Blossom_Vanity.glb'],
 ['6ce7024e117ced15','Clothes rack','Bedroom','👗','Blossom_Open_Clothes_Rack_V2.glb'],
 ['4bb4bb815925a749','Loveseat','Living','🛋️','Blossom_Loveseat_V2.glb'],
 ['8c0652a95c5f135f','Armchair','Living','🪑','Blossom_Armchair_V2.glb'],
 ['bb04d4fded28f29e','Rocking chair','Living','🪑','Blossom_Rocking_Chair_V2.glb'],
 ['c34014ed4a0818f7','Coffee table','Living','🫖','Blossom_Coffee_Table_V2.glb'],
 ['07b6d253e48d5982','Side table','Living','🌼','Blossom_Side_Table_V2.glb'],
 ['8d6c840f42880e16','Floral bookcase','Living','📚','Blossom_Floral_Bookcase_V2.glb'],
 ['721a6015819df7cf','Floor lamp','Living','🕯️','Blossom_Lighting_Floor_Lamp.glb'],
 ['25d38a1b29f3fee4','Refrigerator','Kitchen','🥛','Blossom_Kitchen_Refrigerator.glb'],
 ['f1fd3fccf1874bd9','Kitchen sink','Kitchen','💧','Blossom_Kitchen_Sink.glb'],
 ['cabb353910290b73','Floral stove','Kitchen','🍲','Existing_Sunpetal_Floral_Stove.glb'],
 ['5ada1cfe17b30572','Kitchen counter','Kitchen','🍽️','Blossom_Kitchen_Counter.glb'],
 ['20956c5836796c26','Kitchen island','Kitchen','🥣','Blossom_Kitchen_Island.glb'],
 ['8115a4d4b7009f39','Dining table','Kitchen','🍽️','Blossom_Kitchen_Dining_Table.glb'],
 ['47896a9652d4fb85','Barstool','Kitchen','🪑','Blossom_Kitchen_Barstool.glb'],
 ['713296bb14ad60f7','Sage vanity','Bathroom','🌿','Blossom_Sage_Vanity_V2.glb'],
 ['87f191cf3392c561','Sage toilet','Bathroom','🚽','Blossom_Sage_Toilet_V2.glb'],
 ['3893d194623ba9d1','Glass shower','Bathroom','🚿','Blossom_Glass_Shower_V2.glb'],
 ['69811defa158d020','Clawfoot bath','Bathroom','🛁','Blossom_Clawfoot_Bath_V2.glb'],
 ['8cd340cff49d28d1','Linen basket','Bathroom','🧺','Blossom_Wicker_Linen_Basket_V2.glb'],
 ['interior-extra-bloom-rug','Bloom rug','Decor','🌸','bloom_rug.glb'],
 ['interior-extra-oval-rug','Oval rug','Decor','🌼','kk-rug_oval_A.glb'],
 ['interior-extra-monstera','Monstera plant','Decor','🪴','scenery_monstera_plant_medium_potted.glb'],
 ['interior-extra-pothos','Pothos plant','Decor','🌿','scenery_pothos_plant_medium_potted.glb'],
 ['interior-extra-flowerpot','Terracotta flower pot','Decor','🌷','06_terracotta_flower_pot.glb']
].map(([id,label,category,icon,name])=>Object.freeze({id,label,category,icon,name})));
export const INTERIOR_BY_ID=new Map(INTERIOR_CATALOG.map(x=>[x.id,x]));
export const isAddedFurniture=p=>typeof p?.id==='string'&&p.id.startsWith('furnishing-added-');
export const validFurniturePlacement=p=>isAddedFurniture(p)&&p.role==='furniture'&&p.layer==='Furniture'&&INTERIOR_BY_ID.get(p.assetId)?.name===p.assetName&&p.room==='Added furnishings'&&Array.isArray(p.position)&&p.position.length===3&&p.position.every(Number.isFinite);

// Reuse actual approved Build & Buy decor. Paths are relative to the blueprint
// catalog directory; no model duplication or new generation is necessary.
export const INTERIOR_EXTRAS=Object.freeze({
 'interior-extra-bloom-rug':{assetName:'bloom_rug.glb',stagedUrl:'../build-world-assets/models/bloom_rug.glb',defaultScale:.9880094,flatDecor:true,triangles:0},
 'interior-extra-oval-rug':{assetName:'kk-rug_oval_A.glb',stagedUrl:'../plaza-kit/kk-rug_oval_A.glb',targetSize:1,flatDecor:true,triangles:0},
 'interior-extra-monstera':{assetName:'scenery_monstera_plant_medium_potted.glb',stagedUrl:'../build-world-assets/scenery/scenery_monstera_plant_medium_potted.glb',defaultScale:.417,triangles:0},
 'interior-extra-pothos':{assetName:'scenery_pothos_plant_medium_potted.glb',stagedUrl:'../build-world-assets/scenery/scenery_pothos_plant_medium_potted.glb',defaultScale:.2337,triangles:0},
 'interior-extra-flowerpot':{assetName:'06_terracotta_flower_pot.glb',stagedUrl:'../build-world-assets/models/06_terracotta_flower_pot.glb',defaultScale:.4652103,triangles:0}
});
