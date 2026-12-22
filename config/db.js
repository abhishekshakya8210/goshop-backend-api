import mongoose from "mongoose";

const  connectdb = async()=>{
try{
        await mongoose.connect(process.env.MONGO_URL);
        console.log("mongodb is connected successfully");
        

}catch(e){
    console.log("mongodb is failed ");
}
}
export default connectdb;