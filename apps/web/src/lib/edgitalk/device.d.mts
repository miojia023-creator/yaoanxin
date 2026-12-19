export type Reminder = [time:string, hardwareId:number, pills:number]
export type Drug = [hardwareId:number, name:string, color:number]
export type Confirmation = [hardwareId:number, pills:number, dueMinute:number, confirmedMinute:number]
export type Snapshot = { version:number; sd:0|1; items:Reminder[]; drugs:Drug[]; records:Confirmation[] }
export declare const colors: readonly string[]
export declare function displayMinute(minute:number): string
export declare function toWav(file:Blob): Promise<Blob>
export declare function device(pin?:string): {
  read(): Promise<Snapshot>
  addDrug(name:string, color:number): Promise<number>
  savePlan(snapshot:Snapshot, items:Reminder[], options?:{allowClear?:boolean}): Promise<Snapshot>
  addReminder(snapshot:Snapshot, time:string, id:number, pills:number): Promise<Snapshot>
  removeDrug(id:number): Promise<unknown>
  uploadVoice(audio:Blob): Promise<unknown>
}
