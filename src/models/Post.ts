import mongoose, { Document, Schema } from 'mongoose';

export interface IPost extends Document {
  image: string;
  public_id?: string;
  caption: string;
  author: string;
  createdAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    image: { type: String, required: true },
    public_id: { type: String }, // Cloudinary public_id for deletion
    caption: { type: String, required: true },
    author: { type: String, required: true, default: '@anaidacollections' },
  },
  { timestamps: true }
);

const Post = mongoose.model<IPost>('Post', postSchema);
export default Post;
