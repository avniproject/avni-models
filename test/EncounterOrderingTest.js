import {assert} from "chai";
import Individual from "../src/Individual";
import Encounter from "../src/Encounter";
import ProgramEnrolment from "../src/ProgramEnrolment";
import ProgramEncounter from "../src/ProgramEncounter";
import EncounterType from "../src/EncounterType";
import Concept from "../src/Concept";
import SingleCodedValue from "../src/observation/SingleCodedValue";
import EntityFactory from "./EntityFactory";

function createHistory(Model, Visit) {
    const type = EncounterType.create("Visit");
    function createVisit(date) {
        const visit = Visit.createEmptyInstance();
        visit.encounterDateTime = date;
        visit.encounterType = type;
        return visit;
    }

    const model = Model.createEmptyInstance();
    const earlier = createVisit(new Date(2019, 11, 31));
    earlier.cancelDateTime = new Date(2020, 0, 4);
    const later = createVisit(new Date(2020, 0, 3));
    const current = createVisit(new Date(2020, 0, 5));
    model.encounters = [earlier, current, later];
    return {model, earlier, later, current};
}

describe.each([
    ["Individual", Individual, Encounter],
    ["ProgramEnrolment", ProgramEnrolment, ProgramEncounter]
])("%s", (name, Model, Visit) => {
    it("getEncounters sorts by cancellation time when present and respects filtering", () => {
        const model = Model.createEmptyInstance();
        const older = Visit.createEmptyInstance();
        older.encounterDateTime = new Date(2020, 0, 1);
        const newer = Visit.createEmptyInstance();
        newer.encounterDateTime = new Date(2020, 0, 3);
        const cancelled = Visit.createEmptyInstance();
        cancelled.encounterDateTime = null;
        cancelled.cancelDateTime = new Date(2020, 0, 2);
        const lastCancelled = Visit.createEmptyInstance();
        lastCancelled.encounterDateTime = new Date(2019, 11, 31);
        lastCancelled.cancelDateTime = new Date(2020, 0, 4);
        model.encounters = [older, cancelled, newer, lastCancelled];

        const ids = encounters => encounters.map(encounter => encounter.uuid);
        const expected = ids([lastCancelled, newer, cancelled, older]);
        assert.deepEqual(ids(model.getEncounters(false)), expected);
        assert.deepEqual(ids(model.getEncounters()), expected);
        assert.deepEqual(ids(model.getEncounters(true)), ids([newer, older]));
    });

    it("orders previous visits by encounter time even after a late cancellation", () => {
        const {model, earlier, later, current} = createHistory(Model, Visit);
        assert.equal(model.findLastEncounterOfType(current, ["Visit"]).uuid, later.uuid);
        assert.equal(model.findNthLastEncounterOfType(current, ["Visit"], 1).uuid, earlier.uuid);
    });

    it("returns the latest observation by encounter time", () => {
        const {model, earlier, later, current} = createHistory(Model, Visit);
        const height = EntityFactory.createConcept("height", Concept.dataType.Numeric);
        earlier.observations.push(EntityFactory.createObservation(height, 150));
        later.observations.push(EntityFactory.createObservation(height, 155));

        const previous = model.findLatestObservationFromPreviousEncounters("height", current);
        assert.equal(previous.getValue(), 155);
        assert.equal(model.findLatestObservationFromEncounters("height", current).getValue(), 155);
        assert.equal(model.findLatestObservationFromEncounters("height").getValue(), 155);
    });
});

it("finds the latest matching program visit by encounter time for both concept and answer", () => {
    const {model, earlier, later, current} = createHistory(ProgramEnrolment, ProgramEncounter);
    const symptom = EntityFactory.createConcept("Symptom", Concept.dataType.Coded);
    const fever = EntityFactory.createConcept("Fever", Concept.dataType.NA);
    symptom.addAnswer(fever);
    for (const visit of [earlier, later]) {
        visit.observations.push(EntityFactory.createNonPrimitiveObservation(
            symptom, new SingleCodedValue(fever.uuid)
        ));
    }

    const byConcept = model.findLatestPreviousEncounterWithObservationForConcept(current, "Symptom");
    const byAnswer = model.findLatestPreviousEncounterWithValueForConcept(current, "Symptom", "Fever");
    assert.equal(byConcept.uuid, later.uuid);
    assert.equal(byAnswer.uuid, later.uuid);
});

it("keeps the original order of tied visit dates when searching the entire enrolment", () => {
    const {model, earlier, later} = createHistory(ProgramEnrolment, ProgramEncounter);
    earlier.cancelDateTime = null;
    later.encounterDateTime = earlier.encounterDateTime;
    later.cancelDateTime = new Date(2020, 0, 4);
    const height = EntityFactory.createConcept("height", Concept.dataType.Numeric);
    earlier.observations.push(EntityFactory.createObservation(height, 150));
    later.observations.push(EntityFactory.createObservation(height, 155));
    model.encounters = [earlier, later];

    assert.equal(model.findObservationInEntireEnrolment("height").getValue(), 150);
    assert.equal(model.findLatestObservationInEntireEnrolment("height").getValue(), 155);
});
