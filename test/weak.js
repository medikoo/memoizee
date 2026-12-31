/* eslint id-length: 0, no-shadow: 0, no-unused-vars: 0  */

"use strict";

var Promise = require("plain-promise");

module.exports = function (t) {
	return {
		"": function (a, d) {
			var value = [], obj = {}, memoized, count = 0, x, y, z;
			memoized = t(
				function (arg, x, y) {
					a(arg, obj);
					return x + y;
				},
				{ refCounter: true, dispose: function (val) { value.push(val); } }
			);

			a(memoized(obj, 3, 7), 10);
			a(memoized(obj, 5, 8), 13);
			a(memoized(obj, 12, 4), 16);
			a.deep(value, [], "Pre");
			a(memoized(obj, 5, 8), 13);
			memoized.deleteRef(obj, 5, 8);
			a.deep(value, [], "Pre");
			memoized.deleteRef(obj, 5, 8);
			a.deep(value, [13], "#1");
			value = [];
			memoized.deleteRef(obj, 12, 4);
			a.deep(value, [16], "#2");

			value = [];
			memoized(obj, 77, 11);

			x = {};
			y = {};
			z = {};
			memoized = t(function (arg) { return ++count; });
			a(memoized(x), 1);
			a(memoized(y), 2);
			a(memoized(x), 1);
			a(memoized(z), 3);
			a(count, 3);

			count = 0;
			memoized = t(function (arg) { return ++count; }, { maxAge: 1 });

			memoized(obj);
			setTimeout(function () {
				memoized(obj);
				a(count, 2);
				d();
			}, 100);
		},
		"Resolvers": function (a) {
			var obj = {}, count = 0, memoized, result;
			var resolvers = [
				function (arg) { return arg === "object" ? obj : arg; }, Number, String,
			];
			var options = { resolvers: resolvers };
			memoized = t(function (arg, x, y) {
				a(arg, obj, "Resolved object");
				++count;
				return [x, y];
			}, options);

			result = memoized("object", "1", 2);
			a.deep(result, [1, "2"], "Resolved arguments");
			a(memoized(obj, 1, "2"), result, "Cached result");
			a(count, 1, "Cached call count");
			memoized.delete("object", "1", 2);
			a.deep(memoized(obj, 1, "2"), [1, "2"], "After delete");
			a(count, 2, "Call count after delete");
			a(options.resolvers, resolvers, "Caller resolvers");
		},
		"Promise: Single arg": function (a, d) {
			var obj = {}, ctx = {}, count = 0, err = new Error("Reject"), memoized;
			memoized = t(
				function (arg) {
					a(this, ctx, "Context");
					a(arg, obj, "Arg");
					++count;
					if (count === 1) {
						return new Promise(function (resolve, reject) { reject(err); });
					}
					return new Promise(function (resolve) { resolve("ok-" + count); });
				},
				{ promise: true }
			);

			memoized.call(ctx, obj).done(
				function () {
					a.never();
					d();
				}, function (reason) { a(reason, err, "Initial rejection"); }
			);
			setTimeout(function () {
				a(count, 1, "Initial call count");
				memoized.call(ctx, obj).done(
					function (result) {
						a(result, "ok-2", "Retry after rejection");
						memoized.call(ctx, obj).done(
							function (cached) {
								a(cached, "ok-2", "Cached fulfillment");
								a(count, 2, "Cached call count");
								memoized.delete(obj);
								memoized.call(ctx, obj).done(
									function (afterDelete) {
										a(afterDelete, "ok-3", "After delete");
										a(count, 3, "Call count after delete");
										d();
									}, function () {
										a.never();
										d();
									}
								);
							}, function () {
								a.never();
								d();
							}
						);
					}, function () {
						a.never();
						d();
					}
				);
			}, 20);
		},
		"Promise: Single arg done mode": function (a, d) {
			var obj = {}, count = 0, err = new Error("Reject"), memoized;
			memoized = t(
				function (arg) {
					++count;
					if (count === 1) {
						return new Promise(function (resolve, reject) { reject(err); });
					}
					return new Promise(function (resolve) { resolve("done-" + count); });
				},
				{ promise: "done" }
			);

			memoized(obj).done(
				function () {
					a.never();
					d();
				}, function (reason) { a(reason, err, "Initial rejection"); }
			);
			setTimeout(function () {
				memoized(obj).done(
					function (result) {
						a(result, "done-2", "Retry after rejection");
						a(count, 2, "Called twice");
						d();
					}, function () {
						a.never();
						d();
					}
				);
			}, 20);
		},
		"Promise: Single arg invalid mode": function (a) {
			var memoized = t(
				function (arg) {
					return new Promise(function (resolve) { resolve(arg); });
				},
				{ promise: "invalid" }
			);
			a.throws(function () { memoized({}); }, TypeError);
		},
	};
};
