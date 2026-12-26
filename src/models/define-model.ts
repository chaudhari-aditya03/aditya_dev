import { model, models, type Model, type Schema } from "mongoose";

/**
 * Return an existing compiled model during hot reload, otherwise compile it.
 * Prevents Mongoose OverwriteModelError when modules are re-evaluated in dev.
 */
export function defineModel<T>(name: string, schema: Schema<T>): Model<T> {
  return (models[name] as Model<T> | undefined) ?? model<T>(name, schema);
}
