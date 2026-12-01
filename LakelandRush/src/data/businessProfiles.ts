import navigation from './ambleside-navigation.json';
import type {MapTarget} from '../geo/mapTravel';
export type BusinessProfile={id:string;buildingId:number;name:string;category:string;address:string;description:string;established:string;photo:string;website:string;menu:string;contact:string;phone:string;hours:string;visit:string;products:{name:string;price:string}[];services:string[];target:MapTarget};
const stop=navigation.stops.find(s=>s.id==='picnic')!;
export const PICNIC_PROFILE:BusinessProfile={
 id:'lakeside-picnic',buildingId:256765270,name:'Lakeside Picnic',category:'Ice cream · Coffee · Gifts',address:'Waterhead, Ambleside, LA22 0ES',
 description:'An independent lakeside shop serving locally made luxury ice cream, freshly prepared drinks and a selection of Cumbrian treats and gifts.',
 established:'Independent since 2015',photo:'https://www.lakesidepicnic.co.uk/optimized/responsive/Today-1600.webp',website:'https://www.lakesidepicnic.co.uk/',menu:'https://www.lakesidepicnic.co.uk/menu.html',contact:'https://www.lakesidepicnic.co.uk/contact.html',phone:'+447543522131',
 hours:'Opening hours vary. Please check with the shop before visiting.',
 visit:'Walk in and order at the counter. Purchases are made in store, in queue order; no online booking is offered here.',
 products:[{name:'Luxury Lakes ice cream (single)',price:'£3.50'},{name:'Double espresso',price:'£2.50'},{name:'Americano',price:'£3.00'},{name:'Latte / cappuccino',price:'£3.50'},{name:'Selected soft drinks (330 ml)',price:'£1.50'}],
 services:['Luxury Lakes Ice Cream','Coffee & tea','Cold drinks & snacks','Romney’s Kendal Mint Cake','Lake District souvenirs','Peter Rabbit gifts','Maps & books'],
 target:{id:stop.id,name:stop.name,x:stop.spawn[0],z:stop.spawn[1],kind:stop.kind,curatedId:stop.id}
};
export const BUSINESS_PROFILES:Readonly<Record<string,BusinessProfile>>={[PICNIC_PROFILE.id]:PICNIC_PROFILE};
