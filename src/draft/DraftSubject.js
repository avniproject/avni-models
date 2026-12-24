import ObservationsHolder from "../ObservationsHolder";
import Individual from "../Individual";
import BaseEntity from "../BaseEntity";
import SubjectType from "../SubjectType";
import Gender from "../Gender";
import AddressLevel from "../AddressLevel";
import Observation from "../Observation";
import Point from "../geo/Point";
import SchemaNames from "../SchemaNames";
import _ from "lodash";

class DraftSubject extends BaseEntity {
  static schema = {
    name: SchemaNames.DraftSubject,
    primaryKey: "uuid",
    properties: {
      uuid: "string",
      subjectType: { type: 'object', objectType: 'SubjectType' },
      firstName: "string",
      lastName: {type: "string", optional: true},
      profilePicture: {type: "string", optional: true},
      dateOfBirth: {type: "date", optional: true},
      dateOfBirthVerified: {type: "bool", optional: true},
      gender: { type: 'object', objectType: 'Gender', optional: true },
      registrationDate: "date",
      lowestAddressLevel: { type: 'object', objectType: 'AddressLevel' },
      observations: {type: "list", objectType: "Observation"},
      registrationLocation: { type: 'object', objectType: 'Point', optional: true },
      updatedOn: "date",
      totalMembers: {type: "string", optional: true},
      // Set when the registration was started from a group's Add Member. Uuids rather than links, so that the draft
      // still opens after the group is voided or removed from the phone.
      groupSubjectUUID: {type: "string", optional: true},
      groupRoleUUID: {type: "string", optional: true},
      membershipStartDate: {type: "date", optional: true},
      relationUUID: {type: "string", optional: true},
      headOfHouseholdUUID: {type: "string", optional: true},
      // JSON list of the groups chosen in the form's own group questions.
      groupAffiliations: {type: "string", optional: true}
    },
  };

  constructor(that = null) {
    super(that);
  }

  get subjectType() {
    return this.toEntity("subjectType", SubjectType);
  }

  set subjectType(x) {
    this.that.subjectType = this.fromObject(x);
  }

  get firstName() {
    return this.that.firstName;
  }

  set firstName(x) {
    this.that.firstName = x;
  }

  get lastName() {
    return this.that.lastName;
  }

  set lastName(x) {
    this.that.lastName = x;
  }

  get profilePicture() {
    return this.that.profilePicture;
  }

  set profilePicture(x) {
    this.that.profilePicture = x;
  }

  get dateOfBirth() {
    return this.that.dateOfBirth;
  }

  set dateOfBirth(x) {
    this.that.dateOfBirth = x;
  }

  get dateOfBirthVerified() {
    return this.that.dateOfBirthVerified;
  }

  set dateOfBirthVerified(x) {
    this.that.dateOfBirthVerified = x;
  }

  get gender() {
    return this.toEntity("gender", Gender);
  }

  set gender(x) {
    this.that.gender = this.fromObject(x);
  }

  get registrationDate() {
    return this.that.registrationDate;
  }

  set registrationDate(x) {
    this.that.registrationDate = x;
  }

  get lowestAddressLevel() {
    return this.toEntity("lowestAddressLevel", AddressLevel);
  }

  set lowestAddressLevel(x) {
    this.that.lowestAddressLevel = this.fromObject(x);
  }

  get observations() {
    return this.toEntityList("observations", Observation);
  }

  set observations(x) {
    this.that.observations = this.fromEntityList(x);
  }

  get registrationLocation() {
    return this.toEntity("registrationLocation", Point);
  }

  set registrationLocation(x) {
    this.that.registrationLocation = this.fromObject(x);
  }

  get updatedOn() {
    return this.that.updatedOn;
  }

  set updatedOn(x) {
    this.that.updatedOn = x;
  }

  get totalMembers() {
    return this.that.totalMembers;
  }

  set totalMembers(x) {
    this.that.totalMembers = x;
  }

  get groupSubjectUUID() {
    return this.that.groupSubjectUUID;
  }

  set groupSubjectUUID(x) {
    this.that.groupSubjectUUID = x;
  }

  get groupRoleUUID() {
    return this.that.groupRoleUUID;
  }

  set groupRoleUUID(x) {
    this.that.groupRoleUUID = x;
  }

  get membershipStartDate() {
    return this.that.membershipStartDate;
  }

  set membershipStartDate(x) {
    this.that.membershipStartDate = x;
  }

  get relationUUID() {
    return this.that.relationUUID;
  }

  set relationUUID(x) {
    this.that.relationUUID = x;
  }

  // The head the relation was chosen for.
  get headOfHouseholdUUID() {
    return this.that.headOfHouseholdUUID;
  }

  set headOfHouseholdUUID(x) {
    this.that.headOfHouseholdUUID = x;
  }

  setGroupMembership({groupSubjectUUID, groupRoleUUID, membershipStartDate, relationUUID, headOfHouseholdUUID}) {
    this.groupSubjectUUID = groupSubjectUUID;
    this.groupRoleUUID = groupRoleUUID;
    this.membershipStartDate = membershipStartDate;
    this.relationUUID = relationUUID;
    this.headOfHouseholdUUID = headOfHouseholdUUID;
  }

  get groupAffiliations() {
    return this.that.groupAffiliations;
  }

  set groupAffiliations(x) {
    this.that.groupAffiliations = x;
  }

  setGroupAffiliations(affiliations) {
    this.groupAffiliations = _.isEmpty(affiliations) ? null : JSON.stringify(affiliations);
  }

  getGroupAffiliations() {
    return _.isEmpty(this.groupAffiliations) ? [] : JSON.parse(this.groupAffiliations);
  }

  hasGroupMembership() {
    return !_.isEmpty(this.groupSubjectUUID);
  }

  static create(subject, totalMembers) {
    const draftSubject = new DraftSubject();
    draftSubject.uuid = subject.uuid;
    draftSubject.subjectType = subject.subjectType;
    draftSubject.firstName = subject.firstName;
    draftSubject.lastName = subject.lastName;
    draftSubject.profilePicture = subject.profilePicture;
    draftSubject.dateOfBirth = subject.dateOfBirth;
    draftSubject.registrationDate = subject.registrationDate;
    draftSubject.dateOfBirthVerified = subject.dateOfBirthVerified;
    draftSubject.gender = subject.gender;
    draftSubject.lowestAddressLevel = subject.lowestAddressLevel;
    draftSubject.observations = ObservationsHolder.clone(subject.observations);
    draftSubject.registrationLocation = subject.registrationLocation;
    draftSubject.totalMembers = _.isEmpty(totalMembers) ? null : totalMembers;
    draftSubject.updatedOn = new Date();
    return draftSubject;
  }

  constructIndividual() {
    const individual = new Individual();
    individual.uuid = this.uuid;
    individual.subjectType = this.subjectType.clone();
    individual.firstName = this.firstName;
    individual.lastName = this.lastName;
    individual.profilePicture = this.profilePicture;
    individual.dateOfBirth = this.dateOfBirth;
    individual.registrationDate = this.registrationDate;
    individual.dateOfBirthVerified = this.dateOfBirthVerified;
    individual.gender = _.isNil(this.gender) ? null : this.gender.clone();
    individual.lowestAddressLevel = _.isNil(this.lowestAddressLevel)
      ? null
      : _.assignIn({}, this.lowestAddressLevel);
    individual.observations = ObservationsHolder.clone(this.observations);
    individual.registrationLocation = _.isNil(this.registrationLocation)
      ? null
      : this.registrationLocation.clone();
    individual.voided = false;
    individual.encounters = [];
    individual.enrolments = [];
    individual.relationships = [];
    individual.groupSubjects = [];
    individual.approvalStatuses = [];
    return individual;
  }
}


export default DraftSubject;
