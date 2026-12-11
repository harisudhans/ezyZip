import mongoose from "mongoose"

const taskSchema =  new mongoose.Schema({
    title:{
        type:String,
        required:true,
        trim:true
    },
    owner:{
        type:String,
        required:true,
        trim:true
    },
    status:{
        type:String,
        enum:["To do","In progress","Done"],
        default:"To do"
    },
    description:{
        type: String,
        required:false
    }
});


const Task = mongoose.model("Task",taskSchema,"tasks");//modelname, Schema, DB collection name

export default Task; 