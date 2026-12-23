export class Vessel {
  private readonly contents = new Set<string>();

  add(substanceId: string): void {
    this.contents.add(substanceId);
  }

  remove(substanceId: string): void {
    this.contents.delete(substanceId);
  }

  has(substanceId: string): boolean {
    return this.contents.has(substanceId);
  }

  clear(): void {
    this.contents.clear();
  }

  substances(): Set<string> {
    return new Set(this.contents);
  }

  size(): number {
    return this.contents.size;
  }
}
