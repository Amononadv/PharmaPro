export type Med={id:number;name:string;maker:string;supplier:string;buy:number;sell:number;qty:number;unit:string;exp:string}
const raw:[string,string,number,number,number,string,string][]=[
["Azwine 500mg Tab","General",2800,3300,5,"Box","01-01-2027"],["Diaformin Tab","General",9108,33000,4,"Box","07-01-2028"],
["Mefdol 500mg Tab","General",13750,16500,1,"Box","03-01-2027"],["Ultraflox 500mg Tab","General",19750,23700,1,"Box","04-01-2028"],
["FE-FULL Cap","General",3300,3960,1,"Box","05-01-2027"],["HEMATIN SYRUP-120 ml","General",4500,5400,1,"Bottle","08-01-2027"],
["MECOBA 500 TAB","General",7500,9000,1,"Box","07-01-2028"],["MINI CUF DROPs","General",3360,4032,1,"Bottle","05-01-2027"],
["NUROTON Tab","General",9450,11340,1,"Box","08-01-2028"],["OMGA BEST 1000MG Cap","General",13200,15840,1,"Box","06-01-2027"],
["POLY-VIT SYRUP 120 ml","General",4070,4884,1,"Bottle","05-01-2027"],["D5 (AMANTA)","General",3200,3840,1,"Pcs","09-01-2028"],
["DNS Drip (AMANTA)","General",3200,3840,1,"Pcs","09-01-2028"],["Febramol (AMANTA)","General",3700,4440,1,"Pcs","09-01-2027"],
["Injroxime 750mg Inj","General",2760,3312,1,"Vial","01-01-2028"],["Injxone 1g Inj","General",2100,2520,1,"Vial","01-01-2027"],
["Ostykare Tab","General",5000,6000,1,"Box","06-01-2027"]];
export const meds:Med[]=raw.map((r,i)=>({id:i+1,name:r[0],maker:r[1],supplier:"General",buy:r[2],sell:r[3],qty:r[4],unit:r[5],exp:r[6]}));
export const sales=[{id:1,date:"06:15 09-26-2026",type:"Cash",items:2,total:14235},{id:2,date:"12:35 09-26-2026",type:"Cash",items:2,total:34300}];
export const suppliers=[{name:"omer",total:7224077,paid:3000,tx:[{t:"Payment",a:1000,d:"26-09-2026"},{t:"Payment",a:2000,d:"26-09-2026"},{t:"Purchase",a:7224077,d:"26-09-2026"}]},{name:"666",total:500,paid:0,tx:[]}];
export const users=[{name:"admin",role:"Admin"},{name:"worker",role:"Worker"}];
export const fmt=(n:number)=>"SDG "+n.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
