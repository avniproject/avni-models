import {assert} from "chai";
import EntityFactory from "./EntityFactory";
import moment from "moment";
import Individual from "../src/Individual";
import ProgramEnrolment from "../src/ProgramEnrolment";
import _ from "lodash";
import EncounterType from "../src/EncounterType";
import Concept from "../src/Concept";
import Observation from "../src/Observation";
import SingleCodedValue from "../src/observation/SingleCodedValue";
import Encounter from "../src/Encounter";
import AddressLevelFactory from "./ref/AddressLevelFactory";

let createEnrolment = function (program) {
    const programEnrolment = new ProgramEnrolment();
    programEnrolment.program = program;
    return programEnrolment
};

describe('IndividualTest', () => {
    it('getDisplayAge', () => {
        const individual = new Individual();
        individual.dateOfBirth = '1981-01-01';
        assert.include(individual.getAge().toString(), "years");
    });

    it('staticallyEligiblePrograms', () => {
        const enrolledProgram = EntityFactory.createProgram({});
        const allPrograms = [EntityFactory.createProgram({}), EntityFactory.createProgram({}), enrolledProgram];
        const individual = new Individual();
        individual.enrolments = [createEnrolment(enrolledProgram)];
        assert.equal(individual.staticallyEligiblePrograms(allPrograms).length, 2);
    });

    it('should include programs that allows multiple enrolment even when already enrolled', function () {
        const enrolledProgram = EntityFactory.createProgram({allowMultipleEnrolments: true});
        const allPrograms = [EntityFactory.createProgram({}), EntityFactory.createProgram({}), enrolledProgram];
        const individual = new Individual();
        individual.enrolments = [createEnrolment(enrolledProgram)];
        assert.equal(individual.staticallyEligiblePrograms(allPrograms).length, 3);
    });

    it("sets years based on age of the individual", () => {
        assert.isTrue(new Individual().getAge().isInYears);

        let individual = new Individual();
        individual.dateOfBirth = moment().subtract(2, 'months');
        assert.isFalse(individual.getAge().isInYears);

        individual = new Individual();
        individual.dateOfBirth = moment().subtract(2, 'years');
        assert.isTrue(individual.getAge().isInYears);

        //this is current behaviour because the place it is used in registering individuals does not have weeks.
        individual = new Individual();
        individual.dateOfBirth = moment().subtract(2, 'weeks');
        assert.isTrue(individual.getAge().isInYears);
    });

    it('previousEnrolment', () => {
        const individual = Individual.createEmptyInstance();

        let addEnrolment = function (enrolment) {
            individual.addEnrolment(enrolment);
            return enrolment;
        };

        const program1 = EntityFactory.createProgram({name: 'FooProgram'});
        const program2 = EntityFactory.createProgram({name: 'BarProgram'});
        const programEnrolment1 = addEnrolment(EntityFactory.createEnrolment({
            program: program1,
            enrolmentDateTime: new Date(2010, 1, 1)
        }));
        const programEnrolment2 = addEnrolment(EntityFactory.createEnrolment({
            program: program2,
            enrolmentDateTime: new Date(2012, 1, 1)
        }));
        const programEnrolment3 = addEnrolment(EntityFactory.createEnrolment({
            program: program1,
            enrolmentDateTime: new Date(2014, 1, 1)
        }));
        const programEnrolment4 = addEnrolment(EntityFactory.createEnrolment({
            program: program1,
            enrolmentDateTime: new Date(2017, 1, 1)
        }));
        assert.equal(individual.getPreviousEnrolment('FooProgram', programEnrolment4.uuid).uuid, programEnrolment3.uuid);
        assert.equal(individual.getPreviousEnrolment('FooProgram', programEnrolment3.uuid).uuid, programEnrolment1.uuid);
        assert.equal(individual.getPreviousEnrolment('FooProgram', programEnrolment1.uuid), null);
        assert.equal(individual.getPreviousEnrolment('BarProgram', programEnrolment2.uuid), null);
    });

    it('firstActiveOrRecentEnrolment', () => {
        const individual = Individual.createEmptyInstance();

        let addEnrolment = function (uuid, program, enrolmentDateTime, programExitDateTime) {
            const enrolment = EntityFactory.createEnrolment({
                uuid,
                program,
                enrolmentDateTime,
                programExitDateTime
            });
            individual.addEnrolment(enrolment);
            return enrolment;
        };

        const fooProgram = EntityFactory.createProgram({name: 'FooProgram'});
        const fooEnrol1 = addEnrolment(100, fooProgram, new Date(2001, 1, 1), new Date(2001, 5, 5));
        const fooEnrol2 = addEnrolment(200, fooProgram, new Date(2002, 1, 1), new Date(2002, 5, 5));
        assert.equal(individual.firstActiveOrRecentEnrolment.uuid, 200);

        const fooEnrol3 = addEnrolment(300, fooProgram, new Date(2003, 1, 1));
        assert.equal(individual.firstActiveOrRecentEnrolment.uuid, 300);

        fooEnrol1.programExitDateTime = undefined;
        assert.equal(individual.firstActiveOrRecentEnrolment.uuid, 300);

        fooEnrol3.programExitDateTime = new Date(2003, 2, 2);
        assert.equal(individual.firstActiveOrRecentEnrolment.uuid, 100);
    });


    it('return the latest obs value from all encounters', () => {
        const individual = Individual.createEmptyInstance();
        let concept = EntityFactory.createConcept("height", Concept.dataType.Coded, "concept-1");

        const firstAnnualVisit = createEncounter(new Date(2018, 0, 11), "Annual Visit");
        individual.addEncounter(firstAnnualVisit);
        const obs1 = Observation.create(concept, new SingleCodedValue("answerUUID-1"));
        firstAnnualVisit.observations.push(obs1);

        const firstVisit = createEncounter(new Date(2018, 2, 11), "Monthly Visit");
        individual.addEncounter(firstVisit);
        const obs2 = Observation.create(concept, new SingleCodedValue("answerUUID-2"));
        firstVisit.observations.push(obs2);

        const secondVisit = createEncounter(new Date(2018, 3, 11), "Monthly Visit");
        individual.addEncounter(secondVisit);
        const obs3 = Observation.create(concept, new SingleCodedValue("answerUUID-3"));
        secondVisit.observations.push(obs3);

        const quarterlyVisit = createEncounter(new Date(2018, 3, 11), "Quarterly Visit");
        individual.addEncounter(quarterlyVisit);

        assert.equal(individual.findLatestObservationFromEncounters("height", firstVisit).valueJSON, obs2.valueJSON);
        assert.equal(individual.findLatestObservationFromEncounters("height", secondVisit).valueJSON, obs3.valueJSON);
        assert.equal(individual.findLatestObservationFromPreviousEncounters("height", firstVisit).valueJSON, obs1.valueJSON);
        assert.equal(individual.findLatestObservationFromPreviousEncounters("height", secondVisit).valueJSON, obs2.valueJSON);
        assert.equal(individual.findLastEncounterOfType(secondVisit, ['Monthly Visit']).encounterDateTime, firstVisit.encounterDateTime)
    })

    it('should get full name', function () {
        assert.equal(Individual.getFullName({firstName: 'F', middleName: 'M', lastName: 'L'}), 'F M L');
        assert.equal(Individual.getFullName({firstName: 'F', lastName: 'L'}), 'F L');
        assert.equal(Individual.getFullName({firstName: 'F'}), 'F');
    });

    it('should get full lineage', function () {
        const individual = Individual.createEmptyInstance();
        const state = AddressLevelFactory.create({name: "State1"})
        const district = AddressLevelFactory.create({parent: state, name: "District3"});
        individual.lowestAddressLevel = AddressLevelFactory.create({parent: district, name: "Block10"});
        const fullAddress = individual.fullAddress({t: x => x});
        assert.equal(fullAddress, "State1, District3, Block10");
    });
});

function createEncounter(date, name) {
    const encounter = Encounter.createEmptyInstance();
    encounter.encounterDateTime = date;
    if (!_.isEmpty(name)) encounter.encounterType = EncounterType.create(name);
    return encounter;
}

describe('Individual consents and withdrawals', () => {
    const Consent = require("../src/consent/Consent").default;
    const ConsentWithdrawal = require("../src/consent/ConsentWithdrawal").default;
    const SchemaNames = require("../src/SchemaNames").default;
    const IndividualRelationship = require("../src/relationship/IndividualRelationship").default;

    const aConsent = (uuid) => {
        const consent = new Consent();
        consent.uuid = uuid;
        return consent;
    };
    const aWithdrawal = (uuid) => {
        const withdrawal = new ConsentWithdrawal();
        withdrawal.uuid = uuid;
        return withdrawal;
    };
    const personWith = ({consents = [], withdrawals = []} = {}) => {
        const person = Individual.createEmptyInstance();
        person.consents = consents;
        person.consentWithdrawals = withdrawals;
        return person;
    };
    const serviceFor = (person) => ({findByKey: (key, value) => (value === person.uuid ? person : undefined)});
    const childResource = (uuid, person, parentField = "individualUUID") => ({uuid, _links: {[parentField]: {href: person.uuid}}});

    it('starts a new person with no consents and no withdrawals', () => {
        const person = Individual.createEmptyInstance();
        assert.deepEqual(person.consents, []);
        assert.deepEqual(person.consentWithdrawals, []);
    });

    it('attaches a consent that arrives in a sync to its person', () => {
        const person = personWith();
        const attached = Individual.associateChild(aConsent("c1"), Consent, childResource("c1", person), serviceFor(person));
        assert.deepEqual(_.map(attached.consents, "uuid"), ["c1"]);
    });

    it('attaches a withdrawal that arrives in a sync to its person', () => {
        const person = personWith({consents: [aConsent("c1")]});
        const attached = Individual.associateChild(aWithdrawal("w1"), ConsentWithdrawal, childResource("w1", person), serviceFor(person));
        assert.deepEqual(_.map(attached.consentWithdrawals, "uuid"), ["w1"]);
        assert.deepEqual(_.map(attached.consents, "uuid"), ["c1"]);
    });

    it('keeps the consents and withdrawals when another child of the person arrives', () => {
        const person = personWith({consents: [aConsent("c1")], withdrawals: [aWithdrawal("w1")]});
        const encounter = Encounter.createEmptyInstance();
        const attached = Individual.associateChild(encounter, Encounter, childResource(encounter.uuid, person), serviceFor(person));
        assert.deepEqual(_.map(attached.consents, "uuid"), ["c1"]);
        assert.deepEqual(_.map(attached.consentWithdrawals, "uuid"), ["w1"]);
    });

    it('keeps the consents and withdrawals when a relationship of the person arrives', () => {
        const person = personWith({consents: [aConsent("c1")], withdrawals: [aWithdrawal("w1")]});
        const relationship = new IndividualRelationship();
        relationship.uuid = "r1";
        const attached = Individual.associateRelationship(relationship, IndividualRelationship, childResource("r1", person, "individualAUUID"), serviceFor(person));
        assert.deepEqual(_.map(attached.consents, "uuid"), ["c1"]);
        assert.deepEqual(_.map(attached.consentWithdrawals, "uuid"), ["w1"]);
    });

    it('merges consents and withdrawals of the same person from two sync pages', () => {
        const first = personWith({consents: [aConsent("c1")], withdrawals: [aWithdrawal("w1")]});
        const second = personWith({consents: [aConsent("c2")], withdrawals: [aWithdrawal("w2")]});
        second.uuid = first.uuid;
        assert.sameMembers(_.map(Individual.merge(SchemaNames.Consent)([first, second]).consents, "uuid"), ["c1", "c2"]);
        assert.sameMembers(_.map(Individual.merge(SchemaNames.ConsentWithdrawal)([first, second]).consentWithdrawals, "uuid"), ["w1", "w2"]);
    });

    it('keeps the consents and withdrawals on a person copied for editing', () => {
        const person = personWith({consents: [aConsent("c1")], withdrawals: [aWithdrawal("w1")]});
        const copy = person.cloneForEdit();
        assert.deepEqual(_.map(copy.consents, "uuid"), ["c1"]);
        assert.deepEqual(_.map(copy.consentWithdrawals, "uuid"), ["w1"]);
    });

    it('keeps a consent or a withdrawal added twice only once', () => {
        const person = personWith();
        person.addConsent(aConsent("c1"));
        person.addConsent(aConsent("c1"));
        person.addConsentWithdrawal(aWithdrawal("w1"));
        person.addConsentWithdrawal(aWithdrawal("w1"));
        assert.deepEqual(_.map(person.consents, "uuid"), ["c1"]);
        assert.deepEqual(_.map(person.consentWithdrawals, "uuid"), ["w1"]);
    });

    it('starts a person restored from a registration draft with no consents and no withdrawals', () => {
        const DraftSubject = require("../src/draft/DraftSubject").default;
        const person = Individual.createEmptyInstance();
        const restored = DraftSubject.create(person).constructIndividual();
        assert.deepEqual(restored.consents, []);
        assert.deepEqual(restored.consentWithdrawals, []);
    });
});
