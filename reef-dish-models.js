// Which Tiny Treats model (CC0, Isa Lousberg) shows above the stove for each cooked dish. Dishes without one keep the emoji bubble.
export const DISH_MODEL={
  berryPancakes:'waffle_stacked',jamToast:'bread_slice',garlicBread:'baguette',blueberryMuffins:'muffin',gingerCookies:'cookie',
  strawberryShortcake:'cake_strawberry_slice',harePie:'pie_apple',yuleLog:'cake_chocolate',sunCake:'cake_chocolate_slice',
  hazelnutBrownies:'cake_chocolate_slice',berryCrumble:'pie_cherry',coralTart:'pie_cherry_slice'
};
export const dishModelPath=id=>DISH_MODEL[id]?'./environment/treats/'+DISH_MODEL[id]+'.glb':null;
