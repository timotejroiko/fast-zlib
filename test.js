"use strict";

const zlib = require("./index.js");
const randomStrings = new Array(10).fill().map(() => Math.random().toString(36) + Math.random().toString(36));
const methods = [["Deflate", "Inflate"], ["DeflateRaw", "InflateRaw"], ["Gzip", "Gunzip"], ["Gzip", "Unzip"], ["BrotliCompress", "BrotliDecompress"]];

for(const method of methods) {
	console.log(`testing ${method.join("/")}`);
	const instance = new zlib[method[0]]();
	const instance2 = new zlib[method[1]]();
	const results = [];
	for(const string of randomStrings) {
		const compressed = instance.process(string);
		results.push(compressed);
	}
	let returned = [];
	for(const data of results) {
		const decompressed = instance2.process(data);
		returned.push(decompressed.toString());
	}
	if(returned.join("") !== randomStrings.join("")) { throw new Error(`failed test for ${method.join("/")}`); }
	for(const string of randomStrings) {
		instance.process(string, zlib.constants.Z_NO_FLUSH);
	}
	returned = instance2.process(instance.process(""));
	if(returned.toString() !== randomStrings.join("")) { throw new Error(`failed test for ${method.join("/")}`); }
}

console.log("testing that results are not overwritten by later calls");
for(const method of methods) {
	const instance = new zlib[method[0]]();
	const instance2 = new zlib[method[1]]();
	const inputs = [10, 1000, 16383, 16384, 16385, 32768, 100000, 500].map(size => require("crypto").randomBytes(size));
	const compressed = inputs.map(input => instance.process(input));
	const decompressed = compressed.map(data => instance2.process(data));
	if(!decompressed.every((data, i) => data.equals(inputs[i]))) { throw new Error(`failed test for ${method.join("/")}`); }
}

console.log("testing that big outputs are not copied twice");
{
	const input = Buffer.alloc(100000, "fast-zlib");
	const compressed = new zlib.Deflate().process(input);
	const inflate = new zlib.Inflate();
	const { instance } = inflate;
	const processChunk = instance._processChunk;
	let nativeOutput;
	instance._processChunk = function(...args) {
		nativeOutput = processChunk.apply(this, args);
		return nativeOutput;
	};
	const output = inflate.process(compressed);
	if(!output.equals(input)) { throw new Error("wrong output"); }
	if(output !== nativeOutput) { throw new Error("the output was copied again"); }
}

console.log("all tests passed");
