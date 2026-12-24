import EntityMappingConfig from "../src/Schema";
import EntitySyncStatus from "../src/EntitySyncStatus";

const SYNCED = new Date(2026, 11, 21);

// Runs the Realm migration from the given version over these sync rows.
const migrateFrom = (schemaVersion, syncRows) => {
    const config = EntityMappingConfig.getInstance().getRealmConfig();
    const objects = (name) => name === EntitySyncStatus.schema.name ? syncRows : [];
    config.onMigration({schemaVersion, objects}, {schemaVersion: config.schemaVersion, objects});
};

const syncRow = (entityName, entityTypeUuid) => ({entityName, entityTypeUuid, loadedSince: SYNCED});

describe("Upgrade to schema version 225", () => {
    it("makes the next sync fetch every comment and comment thread again, and nothing else", () => {
        const threadsOfPerson = syncRow("CommentThread", "person");
        const threadsOfHousehold = syncRow("CommentThread", "household");
        const comments = syncRow("Comment", "person");
        const subjects = syncRow("Individual", "person");

        migrateFrom(224, [threadsOfPerson, threadsOfHousehold, comments, subjects]);

        expect(threadsOfPerson.loadedSince).toEqual(EntitySyncStatus.REALLY_OLD_DATE);
        expect(threadsOfHousehold.loadedSince).toEqual(EntitySyncStatus.REALLY_OLD_DATE);
        expect(comments.loadedSince).toEqual(EntitySyncStatus.REALLY_OLD_DATE);
        expect(subjects.loadedSince).toEqual(SYNCED);
    });

    it("does nothing on a phone that has already had it", () => {
        const comments = syncRow("Comment", "person");

        migrateFrom(225, [comments]);

        expect(comments.loadedSince).toEqual(SYNCED);
    });
});
