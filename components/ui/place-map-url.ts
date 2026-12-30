import api from "../../services/api";
export interface Place { id:string; name:string; latitude:number; longitude:number }
export interface MapProps { points:Place[]; selected?:Place }
export function mapUrl({points,selected}:MapProps) {
  return api.defaults.baseURL!.replace(/\/api\/?$/,"")+"/map#"+encodeURIComponent(JSON.stringify({points,selected}));
}
