"use client";

import { ChatBubbleLeftRightIcon } from "@heroicons/react/24/solid";

const testimonialsData = [
  {
    name: "Ashish Sarkar",
    designation: "Regional Head",
    company: "TCS",
    message:
      "Work hard, have faith, build your skills, make strong resumes, look for opportunities outside campus as well. There is no shortcut to success.",
  },
  {
    name: "Shikha Tomar",
    designation: "Growth Associate",
    company: "Growthqai",
    message:
      "Your degree is the starting point, not the destination. Learn beyond the syllabus, follow industry trends, and keep upgrading yourself.",
  },
  {
    name: "Anuj Tiwari",
    designation: "SWE",
    company: "Cognizant",
    message:
      "Focus on building self brand and start preparing for the coming job market. During your Ist half phase of college life, make sure that you work on your soft skills like: decision making, understanding what is right or wrong, should be able to walk alone when no one is there.",
  },
  {
    name: "Smita Makwana",
    designation: "Vice President",
    company: "JPMorgan Chase & Co.",
    message:
      "Your syllabus is the floor and the market specific learning is your target. College studies are your bare minimum, the market should value you. Keep your eyes and ears opened for the new trends that are coming.",
  },
  {
    name: "Dheeraj Assudani",
    designation: "Senior Technical Program Manager",
    company: "Amazon",
    message:
      "I would urge all my juniors to make the best use of these 4 years. Study really really hard, participate in extra curricular activities, organize and participate in events, develop leadership skills, have fun, make friends, develop a strong alumni network, share positives about the institute.",
  },
];

export default function Testimonial() {
  return (
    <section className="my-16">
      <h2 className="mb-8 text-3xl font-semibold">
        Testimonials
      </h2>

      {/* Carousel */}
      <div className="relative overflow-hidden">
        <div
          className="flex w-max animate-scroll gap-8"
          style={{ animationDuration: "40s" }} // 👈 slower than recruiters
        >
          {[...testimonialsData, ...testimonialsData].map((item, i) => (
            <div
              key={i}
              className="
                w-105 shrink-0 rounded-xl border bg-white p-6 shadow-sm
              "
            >
              <ChatBubbleLeftRightIcon className="
                mb-4 size-8 text-blue-600 opacity-80
              " />

              <p className="mb-6 leading-relaxed text-gray-700 italic">
                “{item.message}”
              </p>

              <div>
                <p className="text-xl font-semibold text-gray-900">
                  {item.name}
                </p>
                <p className="text-sm text-gray-600">
                  {item.designation}
                </p>
                <p className="mt-1 text-sm font-medium text-blue-700">
                  {item.company}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
