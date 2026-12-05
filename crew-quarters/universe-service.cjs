'use strict';
const {createStore}=require('./profiles.cjs');
const {createAccountService}=require('./account-service.cjs');
const {createCrewManagement}=require('./crew-management.cjs');
const {createCatalogService}=require('./catalog-service.cjs');
const {createMarketplace}=require('./marketplace.cjs');
const {createRoomService}=require('./room-service.cjs');
const {createGiftService}=require('./gifts.cjs');
const {createGroupAwards}=require('./group-awards.cjs');
const {createWardrobe}=require('./wardrobe.cjs');
function createUniverse(filename){
 const store=createStore(filename);
 return {accounts:createAccountService(store),management:createCrewManagement(store),catalog:createCatalogService(store),market:createMarketplace(store),room:createRoomService(store),gifts:createGiftService(store),groupAwards:createGroupAwards(store),wardrobe:createWardrobe(store)};
}
module.exports={createUniverse};
