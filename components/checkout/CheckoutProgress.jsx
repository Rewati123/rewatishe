import { formatLabel } from "@/lib/utils/case-converter";

export default function CheckoutProgress({ step }) {
  return (
    <div className="flex items-center justify-center mb-8 max-w-6xl mx-auto">
      {[1, 2, 3].map((stepNum) => (
        <div key={stepNum} className="flex items-center">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step >= stepNum
                ? "bg-brand text-white"
                : "bg-gray-200 text-gray-600"
            }`}
          >
            {stepNum}
          </div>
          <span
            className={`ml-2 text-sm ${
              step >= stepNum ? "text-brand" : "text-gray-500"
            }`}
          >
            {stepNum === 1
              ? "Shipping"
              : stepNum === 2
              ? "Payment"
              : formatLabel("Review")}
          </span>
          {stepNum < 3 && <div className="w-16 h-0.5 bg-gray-200 mx-4" />}
        </div>
      ))}
    </div>
  );
}