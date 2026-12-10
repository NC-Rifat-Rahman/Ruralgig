const SKILL_TAG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export class SkillTag {
    private constructor(private readonly value: string) { }

    static create(raw: string): SkillTag {
        const normalized = raw
            .trim()
            .toLowerCase()
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '');

        if (normalized.length === 0) {
            throw new Error(`Invalid skill tag: "${raw}"`);
        }
        if (!SKILL_TAG_PATTERN.test(normalized)) {
            throw new Error(`Skill tag "${normalized}" must be lowercase, hyphenated, alphanumeric`);
        }
        return new SkillTag(normalized);
    }

    toString(): string {
        return this.value;
    }
}
