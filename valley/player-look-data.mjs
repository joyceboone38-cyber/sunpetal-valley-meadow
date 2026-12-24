// A shared wardrobe is available to both player profiles. Models retain their original collection labels.
const make=(person,title,file,sit='shorts',smart=false)=>Object.freeze({person,title,name:person==='joy'?'Joy':'Taylor',file:'./characters/plaza-wardrobe/'+file+'.glb',thumb:'./characters/plaza-wardrobe/thumbs/'+file+'.webp',sit,smart});
export const SHARED_LOOKS=Object.freeze({
 plaza_joy_hibiscus:make('joy','Hibiscus (original)','joy_hibiscus'),
 plaza_taylor_lilybell:make('taylor','Lilybell (original)','taylor_lilybell','dress'),
 plaza_joy_starlight_gala:make('joy','Starlight Gala','joy_starlight_gala','dress',true),
 plaza_joy_coral_cove:make('joy','Coral Cove','joy_coral_cove','shorts',true),
 plaza_joy_apricot_harvest:make('joy','Apricot Harvest','joy_apricot_harvest','shorts',true),
 plaza_joy_peony_festival:make('joy','Peony Festival','joy_peony_festival','dress',true),
 plaza_joy_starling_rider:make('joy','Starling Rider','joy_starling_rider','shorts',true),
 plaza_joy_velvet_eclipse:make('joy','Velvet Eclipse','joy_velvet_eclipse','shorts',true),
 plaza_joy_aurora_glace:make('joy','Aurora Glace · Skating','joy_aurora_glace','dress',true),
 plaza_joy_porcelain_bloom:make('joy','Porcelain Bloom','joy_porcelain_bloom','dress',true),
 plaza_taylor_midnight_lotus:make('taylor','Midnight Lotus','taylor_midnight_lotus','shorts',true),
 plaza_joy_marigold_trail:make('joy','Marigold Trail','joy_marigold_trail','shorts',true),
 plaza_taylor_morpho_cavalier:make('taylor','Morpho Cavalier','taylor_morpho_cavalier','shorts',true),
 plaza_joy_tideglass:make('joy','Tideglass','joy_tideglass','dress',true),
 plaza_joy_sunburst:make('joy','Sunburst','joy_sunburst','dress',true),
});
export const PLAYER_LABELS=Object.freeze(Object.fromEntries(Object.entries(SHARED_LOOKS).map(([id,d])=>[id,d.name])));
export const BASE_LOOK=Object.freeze({joy:'plaza_joy_hibiscus',taylor:'plaza_taylor_lilybell'});
