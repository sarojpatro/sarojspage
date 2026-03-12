import { useState } from "react";

// Curated C++ tips sourced from cppreference.com, isocpp.org, and cplusplus.com
const CPP_TIPS = [
  {
    title: "Prefer `auto` for complex type inference",
    code: `auto it = myMap.find(key); // cleaner than std::map<std::string,int>::iterator`,
    detail: "Using `auto` reduces verbosity and prevents mismatches when types change. — isocpp.org Core Guidelines",
    source: "isocpp.org — ES.11",
  },
  {
    title: "Use range-based for loops",
    code: `for (const auto& elem : vec) { std::cout << elem; }`,
    detail: "Safer than index-based loops — no off-by-one errors and works with any iterable container.",
    source: "cppreference.com — Range-for",
  },
  {
    title: "Prefer `nullptr` over `NULL` or `0`",
    code: `int* p = nullptr;  // not NULL, not 0`,
    detail: "`nullptr` is type-safe (type `std::nullptr_t`) and avoids ambiguous overload resolution.",
    source: "isocpp.org — ES.47",
  },
  {
    title: "Use `std::array` instead of C-style arrays",
    code: `std::array<int, 5> arr = {1,2,3,4,5};\nstd::cout << arr.size(); // knows its size`,
    detail: "`std::array` has bounds-aware methods, works with algorithms, and doesn't decay to a pointer.",
    source: "cppreference.com — std::array",
  },
  {
    title: "RAII: Acquire resources in constructors",
    code: `{ std::ifstream f("data.txt"); } // file closed automatically`,
    detail: "Resource Acquisition Is Initialization ensures cleanup even if exceptions are thrown. The backbone of modern C++.",
    source: "isocpp.org — R.1",
  },
  {
    title: "Move semantics with `std::move`",
    code: `std::vector<int> a = {1,2,3};\nstd::vector<int> b = std::move(a); // no copy`,
    detail: "Moving transfers ownership without copying, giving significant performance gains for large objects.",
    source: "cppreference.com — Move semantics",
  },
  {
    title: "Use `const` wherever possible",
    code: `const int MAX = 100;\nvoid print(const std::string& s);`,
    detail: "Marking values and parameters `const` prevents accidental mutation and helps the compiler optimise.",
    source: "isocpp.org — Con.1",
  },
  {
    title: "Prefer `emplace_back` over `push_back`",
    code: `vec.emplace_back(42);        // constructs in-place\nvec.push_back(MyObj(42));    // copy/move`,
    detail: "`emplace_back` forwards args directly to the constructor, avoiding an extra temporary.",
    source: "cppreference.com — vector::emplace_back",
  },
  {
    title: "Use smart pointers, not raw `new`",
    code: `auto p = std::make_unique<MyClass>(args);`,
    detail: "`unique_ptr` and `shared_ptr` automate memory management and make ownership explicit.",
    source: "isocpp.org — R.11",
  },
  {
    title: "Lambda captures: be explicit",
    code: `int x = 10;\nauto f = [x]() { return x * 2; }; // capture by value`,
    detail: "Avoid `[=]` and `[&]` global captures — explicit captures document intent and prevent dangling refs.",
    source: "isocpp.org — F.52",
  },
  {
    title: "Structured bindings (C++17)",
    code: `auto [key, val] = *myMap.begin();`,
    detail: "Structured bindings unpack pairs, tuples, and structs cleanly without `.first`/`.second`.",
    source: "cppreference.com — Structured bindings",
  },
  {
    title: "Use `[[nodiscard]]` on important return values",
    code: `[[nodiscard]] bool save(const std::string& path);`,
    detail: "Warns the caller if the return value is silently ignored, catching bugs like unchecked error codes.",
    source: "cppreference.com — nodiscard",
  },
];

export default function CppTips() {
  const todayIndex = new Date().getDate() % CPP_TIPS.length;
  const [tipIndex, setTipIndex] = useState(todayIndex);
  const tip = CPP_TIPS[tipIndex];

  const next = () => setTipIndex((i) => (i + 1) % CPP_TIPS.length);
  const prev = () => setTipIndex((i) => (i - 1 + CPP_TIPS.length) % CPP_TIPS.length);

  return (
    <div className="card cpp-card">
      <div className="card-header">
        <span className="card-icon">⚙️</span>
        <h2>C++ Tip of the Day</h2>
        <span className="tip-count">{tipIndex + 1}/{CPP_TIPS.length}</span>
      </div>

      <div className="tip-body">
        <h3 className="tip-title">{tip.title}</h3>
        <pre className="code-block"><code>{tip.code}</code></pre>
        <p className="tip-detail">{tip.detail}</p>
        <p className="tip-source">📖 Source: <em>{tip.source}</em></p>
      </div>

      <div className="tip-nav">
        <button className="nav-btn" onClick={prev}>← Prev</button>
        <button className="nav-btn" onClick={next}>Next →</button>
      </div>
    </div>
  );
}
