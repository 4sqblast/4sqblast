import Topic from "../models/attendance/topic.model";
import { Types } from "mongoose";

export const topics = [
  // Bible Investigation Class (BIC)
  { title: "New Life", position: 1, classTitle: "Bible Investigation Class (BIC)" },
  { title: "Jesus Christ, the Lord", position: 2, classTitle: "Bible Investigation Class (BIC)" },
  { title: "The Abundant Life", position: 3, classTitle: "Bible Investigation Class (BIC)" },
  { title: "The Disciple", position: 4, classTitle: "Bible Investigation Class (BIC)" },
  { title: "Claiming the Promises", position: 5, classTitle: "Bible Investigation Class (BIC)" },
  { title: "Claiming the Promises 2", position: 6, classTitle: "Bible Investigation Class (BIC)" },

  // Basic Foundation Course
  { title: "Problem of Sin", position: 8, classTitle: "Basic Foundation Course" },
  { title: "Plan of Salvation", position: 9, classTitle: "Basic Foundation Course" },
  { title: "Assurance of Salvation", position: 10, classTitle: "Basic Foundation Course" },
  { title: "Water Baptism", position: 11, classTitle: "Basic Foundation Course" },
  { title: "Baptism of the Holy Spirit", position: 12, classTitle: "Basic Foundation Course" },

  // CDC 1
  { title: "Stewardship of Believers", position: 14, classTitle: "CDC 1" },
  { title: "How to Study the Bible", position: 15, classTitle: "CDC 1" },
  { title: "Facing Life's Challenges", position: 16, classTitle: "CDC 1" },
  { title: "Christian Life & Daily strength", position: 17, classTitle: "CDC 1" },
  { title: "Learning A Soul Winning Plan", position: 18, classTitle: "CDC 1" },
  { title: "Locating Evangelism prospects & prayer for them", position: 19, classTitle: "CDC 1" },
  { title: "Cultivate your prospects & present Christ to them", position: 20, classTitle: "CDC 1" },

  // CDC 2 (Membership)
  { title: "Stewardship of Believers", position: 22, classTitle: "CDC 2 (Membership)" },
  { title: "How to Study the Bible", position: 23, classTitle: "CDC 2 (Membership)" },
  { title: "Facing Life's Challenges", position: 24, classTitle: "CDC 2 (Membership)" },
  { title: "Christian Life & Daily strength", position: 25, classTitle: "CDC 2 (Membership)" },
  { title: "Learning A Soul Winning Plan", position: 26, classTitle: "CDC 2 (Membership)" },
  { title: "Locating Evangelism prospects & prayer for them", position: 27, classTitle: "CDC 2 (Membership)" },
  { title: "Cultivate your prospects & present Christ to them", position: 28, classTitle: "CDC 2 (Membership)" },
  { title: "The Holy Scriptures", position: 29, classTitle: "CDC 2 (Membership)" },
  { title: "The Eternal Godhead", position: 30, classTitle: "CDC 2 (Membership)" },
  { title: "The Fall of Man", position: 31, classTitle: "CDC 2 (Membership)" },
  { title: "The Plan of Redemption", position: 32, classTitle: "CDC 2 (Membership)" },
  { title: "Salvation Through Grace", position: 33, classTitle: "CDC 2 (Membership)" },
  { title: "Repentance and Acceptance", position: 34, classTitle: "CDC 2 (Membership)" },
  { title: "The New Birth", position: 35, classTitle: "CDC 2 (Membership)" },
  { title: "Daily Christian Living", position: 36, classTitle: "CDC 2 (Membership)" },
  { title: "Baptism and the Lord's Supper", position: 37, classTitle: "CDC 2 (Membership)" },
  { title: "The Baptism of the Holy Spirit", position: 38, classTitle: "CDC 2 (Membership)" },
  { title: "The Spirit Filled Life", position: 39, classTitle: "CDC 2 (Membership)" },
  { title: "The Gifts and Fruit of the Holy Spirit", position: 40, classTitle: "CDC 2 (Membership)" },
  { title: "Moderation", position: 41, classTitle: "CDC 2 (Membership)" },
  { title: "Divine Healing", position: 42, classTitle: "CDC 2 (Membership)" },
  { title: "The Second Coming of Christ", position: 43, classTitle: "CDC 2 (Membership)" },
  { title: "Church Relationship", position: 44, classTitle: "CDC 2 (Membership)" },
  { title: "Civil Government", position: 45, classTitle: "CDC 2 (Membership)" },
  { title: "The Final Judgment", position: 46, classTitle: "CDC 2 (Membership)" },
  { title: "Heaven", position: 47, classTitle: "CDC 2 (Membership)" },
  { title: "Hell", position: 48, classTitle: "CDC 2 (Membership)" },
  { title: "Spirit Evangelism", position: 49, classTitle: "CDC 2 (Membership)" },
  { title: "Tithes and Offerings", position: 50, classTitle: "CDC 2 (Membership)" },
  { title: "Condition for Membership", position: 51, classTitle: "CDC 2 (Membership)" },
  { title: "Foursquare History", position: 52, classTitle: "CDC 2 (Membership)" },
  { title: "Workers in Training Class", position: 53, classTitle: "CDC 2 (Membership)" },

  // CDC 3 (WIT)
  { title: "Christian Leadership", position: 55, classTitle: "CDC 3 (WIT)" },
  { title: "Mentoring & Discipleship", position: 56, classTitle: "CDC 3 (WIT)" },
  { title: "Understanding people", position: 57, classTitle: "CDC 3 (WIT)" },
  { title: "Spiritual Maturity, Growth & Development", position: 58, classTitle: "CDC 3 (WIT)" },
  { title: "Building Team work", position: 59, classTitle: "CDC 3 (WIT)" },
  { title: "Discipline", position: 60, classTitle: "CDC 3 (WIT)" },
  { title: "Records & Record keeping", position: 61, classTitle: "CDC 3 (WIT)" },
  { title: "Spiritual gift & Manifestation of the Spirit", position: 62, classTitle: "CDC 3 (WIT)" },
  { title: "Review & Evaluation", position: 63, classTitle: "CDC 3 (WIT)" },
  { title: "Teaching Ministry", position: 64, classTitle: "CDC 3 (WIT)" },
  { title: "Prayer Ministry", position: 65, classTitle: "CDC 3 (WIT)" },
  { title: "Mission & Evangelism", position: 66, classTitle: "CDC 3 (WIT)" },
  { title: "Children Ministry", position: 67, classTitle: "CDC 3 (WIT)" },
  { title: "Teens Ministry", position: 68, classTitle: "CDC 3 (WIT)" },
  { title: "Youth Ministry", position: 69, classTitle: "CDC 3 (WIT)" },
  { title: "Singles Ministry", position: 70, classTitle: "CDC 3 (WIT)" },
  { title: "Ushering/Protocol Ministry", position: 71, classTitle: "CDC 3 (WIT)" },
  { title: "Love ministry", position: 72, classTitle: "CDC 3 (WIT)" },
  { title: "Music Ministry", position: 73, classTitle: "CDC 3 (WIT)" },
  { title: "Telephone Counselling Ministry", position: 74, classTitle: "CDC 3 (WIT)" },
  { title: "Counselling", position: 75, classTitle: "CDC 3 (WIT)" },
  { title: "Prison Ministry", position: 76, classTitle: "CDC 3 (WIT)" },
  { title: "Remand Home Ministry", position: 77, classTitle: "CDC 3 (WIT)" },
  { title: "Hospital/Visitation Ministry", position: 78, classTitle: "CDC 3 (WIT)" },
  { title: "Schools Ministry", position: 79, classTitle: "CDC 3 (WIT)" },
  { title: "Market Ministry", position: 80, classTitle: "CDC 3 (WIT)" },
  { title: "Old People's Ministry", position: 81, classTitle: "CDC 3 (WIT)" },
  { title: "Ministry to the Physically Challenged People", position: 82, classTitle: "CDC 3 (WIT)" },
];

const seedTopics = async (
  classMap: Map<string, Types.ObjectId>,
): Promise<Map<string, Types.ObjectId>> => {
  const topicMap = new Map<string, Types.ObjectId>();

  for (const topic of topics) {
    const classId = classMap.get(topic.classTitle);

    if (!classId) throw new Error(`Class not found: ${topic.classTitle}`);

    const doc = await Topic.findOneAndUpdate(
      { title: topic.title, class: classId },
      {
        $set: {
          title: topic.title,
          position: topic.position,
          class: classId,
        },
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );

    if (!doc) throw new Error(`Failed to seed topic: ${topic.title}`);

    topicMap.set(`${topic.classTitle}:${topic.title}`, doc._id);
  }

  console.log("Topics seeded successfully");
  return topicMap;
};

export default seedTopics;
