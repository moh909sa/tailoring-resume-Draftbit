import * as FileSystem from "expo-file-system/legacy";

export async function erasePrivatePdfCache(): Promise<void> {
  const directory = FileSystem.cacheDirectory;
  if (!directory) return;
  const names = await FileSystem.readDirectoryAsync(directory);
  await Promise.all(names.filter(name => name.startsWith("cv-preview-")).map(name =>
    FileSystem.deleteAsync(directory + name, { idempotent: true }),
  ));
}
