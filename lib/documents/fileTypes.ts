export type PrivateFile = {uri: string; filename: string; mime: string; revision: number; pageCount?: number; deviceCopy?: boolean; dispose: () => Promise<void>};
export type FileTarget = {owner: string; id: string; kind: "pdf" | "original"; revision: number; filename: string; mime: string; pageCount?: number; size?: number};
export const fileCacheKind = (kind: FileTarget["kind"], id: string, revision: number) => `file:${kind}:${id}:${revision}`;
export function checkedFileTarget(target: Pick<FileTarget,"owner"|"id"|"revision">) {
  const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
  if (!uuid.test(target.owner) || !uuid.test(target.id) || !Number.isSafeInteger(target.revision) || target.revision < 0) throw new Error("This saved file could not be verified.");
}
