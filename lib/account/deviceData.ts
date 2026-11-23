import AsyncStorage from "@react-native-async-storage/async-storage";

const retired = new Set<string>();
export function retireAccount(owner: string) { retired.add(owner); }
export function accountRetired(owner: string | null | undefined) { return !!owner && retired.has(owner); }
export async function eraseAccountDeviceData(owner: string) {
  const keys = await AsyncStorage.getAllKeys();
  const prefixes = ["cv-editor-v1:", "cv-library-v1:", "tailoring-form-v1:", "tailoring-job-v1:", "tailoring-review-v1:"];
  await AsyncStorage.multiRemove(keys.filter(key => prefixes.some(prefix => key === prefix + owner || key.startsWith(prefix + owner + ":"))));
}
