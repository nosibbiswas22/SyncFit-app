// Shared toJSON: _id -> id, hide internals.
export const jsonTransform = {
  virtuals: false,
  versionKey: false,
  transform(_doc, ret) {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.passwordHash;
    return ret;
  },
};
