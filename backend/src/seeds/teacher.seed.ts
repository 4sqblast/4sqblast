import Teacher from "../models/attendance/teacher.model";
import { Types } from "mongoose";

const teachers = [
  {
    name: "Sis. Bisola Ogundahunsi",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Peter Osawe",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Peter Aniefiok",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Ifejesu",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Joy Ikelegbe",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Ayoola Popoola",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Aye Erumi",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Tosin Kolawole",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Tombra Orokumo",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Wunmi Oseni",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Pastor Adebayo Adisa",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Faith Ocheme",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Joy Kolawole",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Tunde Opaleke",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Bolu Opeoluwa",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Tobi Fatukasi",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Opeyemi Musibau",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Paul Eko",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Bosun",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Posi Aleoluwa",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Blessing Asoluka",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Toyin Dove",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Esther Adewole",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Oiza Yusuf",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Rahamat",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Praise",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Pelumi Sharon",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Busola",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Timileyin Owoseni",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Temitayo Abikoye",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Lucy Imoh",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Mary Omoregie",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Aanu Fatukasi",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Mayowa Ayandare",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Anjola Loto",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Seun Olatunde",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Sis. Adetutu Ajeyomi",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
  {
    name: "Bro. Muyiwa Olubiyi",
    image: "https://ik.imagekit.io/8vyfdxunw/dp%20placeholder.jpg",
  },
];

const seedTeachers = async (): Promise<Map<string, Types.ObjectId>> => {
  const teacherMap = new Map<string, Types.ObjectId>();

  for (const teacher of teachers) {
    const doc = await Teacher.findOneAndUpdate(
      { name: teacher.name },
      { $set: teacher },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    if (!doc) throw new Error(`Failed to seed teacher: ${teacher.name}`);

    teacherMap.set(teacher.name, doc._id);
  }

  console.log("Teachers seeded successfully");

  return teacherMap;
};

export default seedTeachers;
