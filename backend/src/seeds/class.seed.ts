import Class from "../models/attendance/class.model";
import { Types } from "mongoose";

const classes = [
  {
    title: "Bible Investigation Class (BIC)",
    position: 1,
    teachers: [
      "Sis. Joy Kolawole",
      "Sis. Toyin Dove",
      "Sis. Ifejesu",
      "Sis. Tosin Kolawole",
      "Sis. Esther Adewole",
      "Sis. Rahamat",
      "Sis. Praise",
      "Sis. Pelumi Sharon",
      "Sis. Busola",
      "Sis. Timileyin Owoseni",
      "Sis. Oiza Yusuf",
      "Sis. Mary Omoregie",
      "Sis. Aanu Fatukasi",
      "Bro. Tunde Opaleke",
      "Bro. Opeyemi Musibau",
      "Bro. Muyiwa Olubiyi",
      "Bro. Ayoola Popoola",
      "Bro. Paul Eko",
    ],
  },
  {
    title: "Basic Foundation Course",
    position: 2,
    teachers: [
      "Sis. Ifejesu",
      "Sis. Wunmi Oseni",
      "Sis. Toyin Dove",
      "Sis. Tosin Kolawole",
      "Sis. Temitayo Abikoye",
      "Sis. Joy Kolawole",
      "Sis. Blessing Asoluka",
      "Sis. Busola",
      "Bro. Aye Erumi",
      "Bro. Opeyemi Musibau",
      "Bro. Tobi Fatukasi",
      "Bro. Muyiwa Olubiyi",
      "Bro. Bosun",
      "Bro. Tunde Opaleke",
    ],
  },
  {
    title: "CDC 1",
    position: 3,
    teachers: [
      "Bro. Bosun",
      "Sis. Faith Ocheme",
      "Bro. Tobi Fatukasi",
      "Bro. Tombra Orokumo",
      "Bro. Aye Erumi",
      "Bro. Opeyemi Musibau",
      "Sis. Joy Kolawole",
      "Sis. Posi Aleoluwa",
    ],
  },
  {
    title: "CDC 2 (Membership)",
    position: 4,
    teachers: [
      "Pastor Adebayo Adisa",
      "Sis. Tosin Kolawole",
      "Bro. Bosun",
      "Bro. Tobi Fatukasi",
      "Bro. Peter Osawe",
      "Bro. Peter Aniefiok",
      "Sis. Faith Ocheme",
      "Sis. Joy Kolawole",
      "Sis. Lucy Imoh",
      "Sis. Joy Ikelegbe",
      "Sis. Bolu Opeoluwa",
      "Sis. Busola",
      "Sis. Timileyin Owoseni",
      "Sis. Wunmi Oseni",
      "Sis. Adetutu Ajeyomi",
      "Sis. Bisola Ogundahunsi",
      "Bro. Tombra Orokumo",
    ],
  },
  {
    title: "CDC 3 (WIT)",
    position: 5,
    teachers: [
      "Bro. Tobi Fatukasi",
      "Sis. Bolu Opeoluwa",
      "Sis. Blessing Asoluka",
      "Sis. Wunmi Oseni",
      "Sis. Pelumi Sharon",
    ],
  },
  {
    title: "Young Adults",
    position: 6,
    teachers: [
      "Sis. Toyin Dove",
      "Bro. Peter Osawe",
      "Bro. Peter Aniefiok",
      "Sis. Blessing Asoluka",
      "Sis. Tosin Kolawole",
      "Sis. Ifejesu",
      "Sis. Timileyin Owoseni",
      "Sis. Temitayo Abikoye",
      "Sis. Pelumi Sharon",
      "Sis. Busola",
    ],
  },
];

const seedClasses = async (
  teacherMap: Map<string, Types.ObjectId>,
): Promise<Map<string, Types.ObjectId>> => {
  const classMap = new Map<string, Types.ObjectId>();

  for (const classData of classes) {
    const teacherIds = classData.teachers.map((name) => {
      const id = teacherMap.get(name);
      if (!id) throw new Error(`Teacher not found: ${name}`);
      return id;
    });

    const doc = await Class.findOneAndUpdate(
      { title: classData.title },
      {
        $set: {
          title: classData.title,
          position: classData.position,
          teachers: teacherIds,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    if (!doc) throw new Error(`Failed to seed class: ${classData.title}`);

    classMap.set(doc.title, doc._id);
  }

  console.log("Classes seeded successfully");
  return classMap;
};

export default seedClasses;
