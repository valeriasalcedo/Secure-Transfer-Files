import { readFileSync, writeFileSync, existsSync } from 'node:fs';


export class FileManager {
  constructor(dbPath) {
    this.dbPath = dbPath;
  }

  getFiles() {
    if (existsSync(this.dbPath)) {
      return JSON.parse(readFileSync(this.dbPath, 'utf8'));
    }
    return [];
  }

  saveFiles(files) {
    writeFileSync(this.dbPath, JSON.stringify(files, null, 2));
  }

  addFile(fileMetadata) {
    const files = this.getFiles();
    files.push(fileMetadata);
    this.saveFiles(files);
    return fileMetadata;
  }

  deleteFile(id) {
    const files = this.getFiles();
    const index = files.findIndex(f => f.id === id);
    if (index !== -1) {
      files.splice(index, 1);
      this.saveFiles(files);
      return true;
    }
    return false;
  }

  getFile(id) {
    const files = this.getFiles();
    return files.find(f => f.id === id);
  }
}
