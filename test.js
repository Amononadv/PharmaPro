const arr = [
  { id: 0, name: "omer", age: 30 },
  { id: 1, name: "ali", age: 22 },
  { id: 2, name: "mohammed", age: 66 },
];

const idsStart = process.argv.slice(2, 3);
const idsend = process.argv.slice(3, 4);

console.log(arr.slice(idsStart, idsend));
