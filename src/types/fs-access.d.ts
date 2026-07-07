// Minimal type declarations for the File System Access API (not in TS lib.dom
// for the current target, but supported by Chrome/Edge at runtime).

interface FileSystemHandlePermissionDescriptor {
  mode?: 'read' | 'readwrite'
}

interface FileSystemHandle {
  queryPermission(descriptor?: FileSystemHandlePermissionDescriptor): Promise<PermissionState>
  requestPermission(descriptor?: FileSystemHandlePermissionDescriptor): Promise<PermissionState>
}

interface Window {
  showDirectoryPicker(options?: {
    id?: string
    mode?: 'read' | 'readwrite'
    startIn?: FileSystemHandle | string
  }): Promise<FileSystemDirectoryHandle>
}

declare function showDirectoryPicker(options?: {
  id?: string
  mode?: 'read' | 'readwrite'
  startIn?: FileSystemHandle | string
}): Promise<FileSystemDirectoryHandle>
