import amqp from "amqplib";
import config from "../config/config.js"

let channel, connection;

export const connect = async() => {

        connection = await amqp.connect(config.REBBITMQ_URI);

        channel = await connection.createChannel();

        console.log("Connected to RabbitMQ");

    
}

export const publishToQueue = async (queueName, data)=> {
    await channel.assertQueue(queueName, { durable: true });
    await channel.sendToQueue(queueName, Buffer.from(JSON.stringify(data)));

    console.log("Message sent to queue", queueName);
}


export const subscribeToQueue = async ( queueName, callback ) => {
    await channel.assertQueue(queueName, { durable: true });

    channel.consume( queueName, async (msg) => {
        await callback(JSON.parse(msg.content.toString()))
        await channel.ack(msg);
    })
}